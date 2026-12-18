import {getStore} from '@netlify/blobs'
import {respond} from '../../gateway.mjs'
export default async (request,context)=>respond(request,context,process.env,()=>getStore({name:'atlas-budget-v1',consistency:'strong'}),fetch)
export const config={rateLimit:{action:'rate_limit',windowLimit:5,windowSize:60,aggregateBy:['ip']}}
