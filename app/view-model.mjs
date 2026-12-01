import {effectiveStatus,isRejectedAfterInterview,hasSentApplication,interviewDetails,hasReceivedOffer} from './status-history.mjs';
// Keep filtering/sorting independent of the DOM so priority rules can be tested.
export const EMPTY='__empty__';
export const APPLIED_TOTAL='Applied in total';
export const INTERVIEW_TOTAL='Interviews in total';
export const OFFER_TOTAL='Offers in total';
export const REJECTED_AFTER_INTERVIEW='Rejected after Interview';
// Last interview is a display/filter value derived from the existing milestone/history.
export const columnValue=(job,key)=>key==='lastInterview'?interviewDetails(job).interviewDate:job[key];
export function choicesFor(job,key){
 if(key==='country')return job.countries?.length?job.countries:[EMPTY];
 if(key==='star'){
  const choices=[job.status==='Shortlisted'?'Shortlisted':job.status==='Dismissed'?'Dismissed':'Other'];
  if(job.urgent)choices.unshift('Urgent');
  return choices;
 }
 const v=key==='status'?effectiveStatus(job):columnValue(job,key);
 const choices=[v==null||v===''?EMPTY:String(v)];
 if(key==='status'){
  if(isRejectedAfterInterview(job))choices.push(REJECTED_AFTER_INTERVIEW);
  if(hasSentApplication(job))choices.push(APPLIED_TOTAL);
  if(interviewDetails(job).hasInterview)choices.push(INTERVIEW_TOTAL);
  if(hasReceivedOffer(job))choices.push(OFFER_TOTAL);
 }
 return choices;
}
export function filterAndSort(jobs,{filters={},search='',sort='fit',direction=-1,prioritizeProgress=false,dismissedLast=true}={}){
 const query=search.toLocaleLowerCase();
 return jobs.filter(j=>{
  if(query&&![j.company,j.title,j.group,j.reasoning,j.gaps,j.notes,j.locationRaw].join(' ').toLocaleLowerCase().includes(query))return false;
  return Object.entries(filters).every(([key,value])=>{
   // Unchecked options mean no filter, so selecting one value takes one click.
   if(Array.isArray(value))return !value.length||choicesFor(j,key).some(v=>value.includes(v));
   if(!value)return true;
   if(['firstSeen','applicationDate','lastInterview'].includes(key))return Boolean(columnValue(j,key))&&columnValue(j,key)>=value;
   return String(j[key]??'').toLocaleLowerCase().includes(value.toLocaleLowerCase());
  });
 }).sort((a,b)=>{
  // Working views defer dismissed positions; statistics use the selected sort alone.
  if(dismissedLast){
   const group=Number(a.status==='Dismissed')-Number(b.status==='Dismissed');
   if(group)return group;
  }
  // Group stages first; the selected column still sorts within each group.
  if(prioritizeProgress){
   const rank={Offer:0,Interview:1,Applied:2};
   const stageOrder=(rank[effectiveStatus(a)]??3)-(rank[effectiveStatus(b)]??3);
   if(stageOrder)return stageOrder;
  }
  const value=j=>sort==='star'?2*Number(Boolean(j.urgent))+Number(j.status==='Shortlisted'):sort==='country'?(j.countries||[]).join(','):sort==='status'?effectiveStatus(j):columnValue(j,sort);
  const av=value(a),bv=value(b),missing=v=>v==null||v==='';
  // Highest fit breaks ties regardless of the primary sort direction.
  const fitOrder=(b.fit??0)-(a.fit??0);
  if(missing(av)||missing(bv))return missing(av)?(missing(bv)?fitOrder:1):-1;
  const primaryOrder=direction*(sort==='fit'||sort==='star'?av-bv:String(av).localeCompare(String(bv),undefined,{numeric:true}));
  return primaryOrder||fitOrder;
 });
}
