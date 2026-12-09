const {test} = require('node:test');
const assert = require('node:assert/strict');
const {validCommand} = require('./validation.cjs');
const settings={camera:0,width:960,height:540,fps:30,mirror:true,sound:true,hold:1,sensitivity:.65,cooldown:1,intensity:1,quality:'balanced',gesture:'victory',returnGesture:'victory',virtualBackend:'obs'};
test('OBS Virtual Camera can be connected and disconnected',() => { assert.equal(validCommand({action:'virtual',enabled:true}),true); assert.equal(validCommand({action:'virtual',enabled:false}),true); assert.equal(validCommand({action:'virtual',enabled:'yes'}),false); });
test('both supported Windows drivers can start the worker',() => { for(const virtualBackend of ['obs','unitycapture']) assert.equal(validCommand({action:'start',effect:'normal',settings:{...settings,virtualBackend}}),true); assert.equal(validCommand({action:'start',effect:'normal',settings:{...settings,virtualBackend:'virtualdesktop'}}),false); });
test('arbitrary executable commands and unbounded settings are rejected',() => { assert.equal(validCommand({action:'exec',command:'cmd.exe'}),false); assert.equal(validCommand({action:'start',effect:'normal',settings:{...settings,width:90000}}),false); });
