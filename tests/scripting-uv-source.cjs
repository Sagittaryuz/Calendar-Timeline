const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../scripting/scripts/Calendar Timeline Scripting/original-engine.js'),'utf8');
const start=source.indexOf('async function loadOpenMeteoWeather(');
const end=source.indexOf('\nasync function ',start+1);
assert(start>=0&&end>start);
let url='';
const context={Date,Intl,Number,Math,Array,String,encodeURIComponent,
 SETTINGS:{openMeteoForecastDays:8,openMeteoBaseURL:'https://example.test'},
 TITLE_CARD_COUNT:7,WEATHER_HISTORY_DAYS:7,
 finiteWeatherNumber:v=>v==null||!Number.isFinite(Number(v))?null:Number(v),
 parseWeatherTimestamp:v=>Date.parse(v),openMeteoWeatherSymbol:()=>'',
 Request:class{constructor(value){url=value;} async loadJSON(){return {hourly:{time:['2026-12-22T12:00:00Z','2026-12-22T13:00:00Z'],temperature_2m:[29,30],uv_index:[8.3,null],wind_speed_10m:[12,0],wind_direction_10m:[90,null],wind_gusts_10m:[24,null]},daily:{}};}}
};
vm.createContext(context);vm.runInContext(source.slice(start,end),context);
(async()=>{const result=await context.loadOpenMeteoWeather({latitude:0,longitude:0});
 assert(url.includes('uv_index'));assert.equal(result.hours[0].uvIndex,8.3);assert.equal(result.hours[1].uvIndex,null);
 for(const variable of ['wind_speed_10m','wind_direction_10m','wind_gusts_10m','wind_speed_unit=kmh'])assert(url.includes(variable));
 assert.deepEqual(Array.from(result.hours, ({windSpeed,windDirection,windGust})=>[windSpeed,windDirection,windGust]),[[12,90,24],[0,null,null]]);
 console.log('PASS: Open-Meteo UV and wind, including calm and missing values.');
})().catch(error=>{console.error(error);process.exitCode=1;});
