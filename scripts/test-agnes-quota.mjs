import assert from 'node:assert/strict';
import { test } from 'node:test';
import { route } from '../proxy/gateway.mjs';

test('Per-user Jakarta quota permits call 1000, rejects 1001 and resets the following day', async t => {
  process.env.FIREBASE_PROXY_REFRESH = 'fixture';
  process.env.FIREBASE_WEB_API_KEY = 'fixture';
  let calls = 0;
  let used = 999;
  let date = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Jakarta'}).format();
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    const json = value=>Response.json(value);
    if (url.includes('accounts:lookup')) return json({users:[{localId:'test'}]});
    if (url.includes('securetoken.googleapis.com')) return json({id_token:'fixture',expires_in:3600});
    if (url.includes('/adminSecrets/aiProvider')) return json({fields:{
      enabled:{booleanValue:true},apiKey:{stringValue:'fixture'},dailyLimit:{integerValue:'1000'}
    }});
    if (url.includes('/users/test')) {
      if (opts.method==='PATCH') {
        const {fields}=JSON.parse(opts.body);
        used=Number(fields.aiRequestsToday.integerValue);
        date=fields.aiQuotaDate.stringValue;
        return json({});
      }
      return json({fields:{aiQuotaDate:{stringValue:date},aiRequestsToday:{integerValue:String(used)}},updateTime:'fixture'});
    }
    if(url.includes('aiUsageLogs')) return json({});
    if(url.includes('apihub.agnes-ai.com')){
      calls++;
      assert.equal(JSON.parse(opts.body).response_format.type,'json_object');
      return json({choices:[{message:{content:'{"steps":[]}'}}]});
    }
    throw Error('Unexpected network destination');
  });
  async function send(){
    const res={setHeader(){},status(code){this.code=code;return this},json(data){this.data=data}};
    await route('chat')({method:'POST',headers:{authorization:'Bearer fixture'},body:{
      feature:'roadmap',breakdown:{language:'id',goal:'Kue',tasks:[{id:'1',title:'Uji tawaran'}]}
    }},res);
    return res;
  }
  assert.deepEqual((await send()).data.usage,{remainingToday:0,dailyLimit:1000});
  assert.equal((await send()).code,429);
  assert.equal(calls,1);
  date='2000-01-01';
  assert.equal((await send()).data.usage.remainingToday,999);
  assert.equal(calls,2);
});
