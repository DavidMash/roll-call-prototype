import {expect,it} from 'vitest';
import {feedbackSnapshot,sanitizeReliability} from '../reliability';
import {parseNoteInput, readDiagnostics} from '../../server/runExplorer';

it('accepts only known counters and coarse flags, never a client archive claim',()=>{
  const input={id:'12345678-1234-4123-8123-123456789abc',scope:'mid_run',runId:'test',body:'example',
    round:1,screen:'round',latestActionId:24,diagnostics:{accepted:24,durable:23,queued:22,acknowledged:11,
      archived:99,online:false,status:'syncing',mode:'daily',speed:'private',account:'test',snapshot:{},width:-1}};
  const expected={accepted:24,durable:23,queued:22,acknowledged:11,online:false,status:'syncing',mode:'daily'};
  expect(sanitizeReliability({build:'abcdef123456',revision:34})).toEqual({build:'abcdef123456',revision:34});
  expect(sanitizeReliability({build:'private text'})).toBeUndefined();
  expect(parseNoteInput(input).diagnostics).toEqual(expected);
  expect(readDiagnostics(JSON.stringify({...expected,archived:7}))).toEqual({...expected,archived:7});
  expect(parseNoteInput({...input,diagnostics:'malformed'}).body).toBe(input.body);
  expect(readDiagnostics('{')).toBeUndefined();
  expect(sanitizeReliability({get accepted(){throw Error()}})).toBeUndefined();
  expect(feedbackSnapshot(()=>{throw Error()})).toBeUndefined();
});
