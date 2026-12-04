// Shared user-owned stage history for the editor, storage and Excel export.
export const STATUS_VALUES=['New','Shortlisted','Applied','Interview','Offer','Rejected','Withdrawn','Dismissed'];
export const INTERVIEW_OUTCOMES=['Rejected','Offer','Withdrawn'];
export class StatusHistoryError extends Error{}
export function validStageDate(value,{allowEmpty=true}={}){
 return allowEmpty&&value===''||typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
}
export const MILESTONE_DATES = ['interviewDate', 'interviewOutcomeDate', 'offerDate'];
export const MAX_INTERVIEWS=8;
export const canRemoveInterview=(rounds,index)=>Number.isInteger(index)&&index>0&&index===rounds.length-1;
// Legacy reads are isolated here; new writes store one canonical array.
export function interviewRounds(job){
 if(Array.isArray(job.interviews))return job.interviews;
 const history=Array.isArray(job.statusHistory)?job.statusHistory:[];
 const date=job.interviewDate??history.findLast(event=>event?.status==='Interview')?.date;
 return date!==undefined||effectiveStatus(job)==='Interview'?[{date:date??'',notes:''}]:[];
}
export function validateInterviews(rounds){
 if(!Array.isArray(rounds)||rounds.length>MAX_INTERVIEWS)throw new StatusHistoryError('Record at most eight interviews.');
 for(const round of rounds)if(!round||typeof round!=='object'||Array.isArray(round)||Object.keys(round).some(key=>!['date','notes'].includes(key))||!validStageDate(round.date)||typeof round.notes!=='string'||round.notes.length>5000)throw new StatusHistoryError('Each interview needs a valid date (or blank) and notes of at most 5000 characters.');
}

export function interviewDetails(job) {
 const history = Array.isArray(job.statusHistory) ? job.statusHistory : [];
 const interview = history.findLastIndex(event => event?.status === 'Interview');
 const result = interview < 0 ? undefined : history.slice(interview + 1).findLast(event => INTERVIEW_OUTCOMES.includes(event?.status));
 // An explicit empty date suppresses legacy dates; current status still counts.
 // Only records without the modern field may use a dated legacy event.
 const rounds=interviewRounds(job);
 const interviewDate = rounds.findLast(round=>validStageDate(round.date,{allowEmpty:false}))?.date??'';
 const hasInterview = effectiveStatus(job) === 'Interview' || validStageDate(interviewDate,{allowEmpty:false});
 const outcome = hasInterview && INTERVIEW_OUTCOMES.includes(effectiveStatus(job)) ? effectiveStatus(job) : '';
 return {
  hasInterview,
  interviews:rounds,
  interviewDate,
  interviewOutcome: outcome,
  interviewOutcomeDate: job.interviewOutcomeDate ?? (result?.status === outcome && outcome !== 'Offer' ? result?.date || '' : ''),
  offerDate: job.offerDate ?? (result?.status === 'Offer' ? result.date : history.findLast(event => event?.status === 'Offer')?.date || '')
 };
}

// Compatibility for older records; new saves keep only the main status.
export function effectiveStatus(job) {
 if (job.status === 'Interview' && INTERVIEW_OUTCOMES.includes(job.interviewOutcome)) return job.interviewOutcome;
 return job.status;
}

export function hasSentApplication(job) {
 const history = Array.isArray(job.statusHistory) ? job.statusHistory : [];
 const date = job.applicationDate ?? history.findLast(event => event?.status === 'Applied')?.date;
 return validStageDate(date,{allowEmpty:false}) || ['Applied','Interview','Offer'].includes(effectiveStatus(job));
}

export function isRejectedAfterInterview(job) {
 return effectiveStatus(job) === 'Rejected' && interviewDetails(job).hasInterview;
}

export function hasReceivedOffer(job) {
 return effectiveStatus(job)==='Offer' || validStageDate(interviewDetails(job).offerDate,{allowEmpty:false});
}
// Notes are private context, not a change to generated application-status text.
export function milestoneSignature(job){
 const details=interviewDetails(job);
 return JSON.stringify({...details,interviews:details.interviews.map(round=>({date:round.date}))});
}

export function validateMilestones(fields) {
 if(Object.hasOwn(fields,'interviews')&&Object.hasOwn(fields,'interviewDate'))throw new StatusHistoryError('Use interviews instead of a separate interviewDate.');
 if(Object.hasOwn(fields,'interviews'))validateInterviews(fields.interviews);
 if(Object.hasOwn(fields,'nextInterview')&&fields.nextInterview!==true)throw new StatusHistoryError('Invalid next interview action.');
 if(Object.hasOwn(fields,'removeInterview')&&(!Number.isInteger(fields.removeInterview)||fields.removeInterview<1||fields.removeInterview>=MAX_INTERVIEWS))throw new StatusHistoryError('Invalid interview round.');
 for (const key of MILESTONE_DATES) {
  if (Object.hasOwn(fields,key) && !validStageDate(fields[key])) throw new StatusHistoryError('Enter a valid ' + ({interviewDate:'interview date',interviewOutcomeDate:'outcome date',offerDate:'offer date'})[key] + '.');
 }
 if (Object.hasOwn(fields,'interviewOutcome') && !['', ...INTERVIEW_OUTCOMES].includes(fields.interviewOutcome)) throw new StatusHistoryError('Invalid interview outcome.');
}

export function updateStage(job, input, today) {
 validateMilestones(input);
 const before = interviewDetails(job), oldStatus = effectiveStatus(job);
 const rounds=structuredClone(input.interviews??before.interviews);
 if(Object.hasOwn(input,'interviewDate')){
  if(!rounds.length)rounds.push({date:'',notes:''});
  rounds.at(-1).date=input.interviewDate;
 }
 if(input.nextInterview){
  if(oldStatus!=='Interview'||input.status!=='Interview')throw new StatusHistoryError('Next interview is available only while interviewing.');
  if(!rounds.length)rounds.push({date:'',notes:''});
  if(rounds.length>=MAX_INTERVIEWS)throw new StatusHistoryError('Record at most eight interviews.');
  rounds.push({date:'',notes:''});
 }
 if(Object.hasOwn(input,'removeInterview')){
  if(input.nextInterview||!canRemoveInterview(rounds,input.removeInterview))throw new StatusHistoryError('Only the last interview can be removed; keep Interview 1.');
  rounds.splice(input.removeInterview);
 }
 const legacyOutcome = Object.hasOwn(input,'interviewOutcome');
 if (legacyOutcome && !before.hasInterview && !['Interview','Offer'].includes(input.status)) throw new StatusHistoryError('Record an interview before setting its outcome.');
 let status = legacyOutcome ? input.interviewOutcome || 'Interview' : input.status;
 // Only the first date can roll back Interview, and later dated rounds prevent it.
 const firstInterviewCleared=oldStatus==='Interview'&&['Interview','Shortlisted'].includes(status)&&Boolean(before.interviews[0]?.date)&&rounds[0]?.date===''&&!rounds.slice(1).some(later=>Boolean(later.date));
 if(firstInterviewCleared)status='Shortlisted';
 // Clearing a recorded application date corrects a pending application back to the shortlist.
 // Undated legacy applications and deliberate moves to other stages stay unchanged.
 if(oldStatus==='Applied'&&status==='Applied'&&job.applicationDate&&input.applicationDate==='')status='Shortlisted';
 const changed = status !== oldStatus;
 job.status = status;
 if(changed&&status==='Applied')job.urgent=false;
 delete job.interviewOutcome;
 delete job.interviewDate;
 // A real transition gets a new application date; ordinary saves keep edits/clears.
 if (Object.hasOwn(input,'applicationDate') || status === 'Applied' && changed) job.applicationDate = input.applicationDate ?? today;
 // Backward corrections remove later milestones, including their legacy fallbacks.
 if (changed && ['New','Shortlisted','Applied'].includes(status)) {
  job.interviewOutcomeDate='';job.offerDate='';
  job.interviews=firstInterviewCleared?rounds:[];
  return;
 }
 if(status==='Interview'&&!rounds.length)rounds.push({date:'',notes:''});
 if(rounds.length||Object.hasOwn(job,'interviews')||Object.hasOwn(input,'interviews'))job.interviews=rounds;
 if (['Rejected','Withdrawn'].includes(status)) {
  job.interviewOutcomeDate = input.interviewOutcomeDate ?? (changed ? today : before.interviewOutcomeDate);
 } else if (changed) job.interviewOutcomeDate='';
 if (status === 'Interview' && changed) job.offerDate='';
 if (Object.hasOwn(input,'offerDate') || status === 'Offer' && changed) job.offerDate = input.offerDate ?? today;
}

function datedLabel(status, date, labels,number='') {
 const label = (labels[status] || status)+(number?' '+number:'');
 return date ? label + ' ' + date.split('-').reverse().join('.') : label;
}

export function interviewHistoryText(job, labels = {}) {
 const details = interviewDetails(job);
 const status = effectiveStatus(job);
 if (!details.hasInterview) return status === 'Offer' && details.offerDate ? datedLabel(status, details.offerDate, labels) : '';
 const parts = details.interviews.map((round,index)=>datedLabel('Interview',round.date,labels,index?index+1:''));
 const outcome = details.interviewOutcome;
 if (outcome) parts.push(datedLabel(outcome, outcome === 'Offer' ? details.offerDate : details.interviewOutcomeDate, labels));
 if (status !== (outcome || 'Interview')) parts.push(datedLabel(status, status === 'Offer' ? details.offerDate : '', labels));
 return parts.join(' -> ');
}
