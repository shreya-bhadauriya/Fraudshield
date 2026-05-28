const USER = { name:'', email:'', pass:'', card:'', cardName:'', cardExp:'', city:'', spend:800 };
const S = {
  total:0, fraud:0, warn:0, safe:0,
  autoOn:true, speedSec:3, fraudRate:20,
  alertCounts:{geo:0,amount:0,beh:0},
  alerts:[],
  thresholds:{warnAmt:500,alertAmt:1000,svmWarn:40,svmAlert:70,geoWarn:500,geoAlert:2000}
};
let simTimer=null, countdownTimer=null, countdownVal=0, alertChartInst=null, spendChartInst=null;
const mapDots={};
let alertId=0;

const CITIES={
  'Bengaluru,IN':{lat:12.97,lng:77.59,label:'Bengaluru, IN',mapX:72,mapY:56,risk:0},
  'Mumbai,IN':   {lat:19.07,lng:72.87,label:'Mumbai, IN',   mapX:66,mapY:50,risk:0},
  'Delhi,IN':    {lat:28.67,lng:77.22,label:'Delhi, IN',    mapX:68,mapY:40,risk:0},
  'Chennai,IN':  {lat:13.08,lng:80.27,label:'Chennai, IN',  mapX:73,mapY:58,risk:0},
  'Hyderabad,IN':{lat:17.38,lng:78.48,label:'Hyderabad, IN',mapX:70,mapY:54,risk:0},
  'London,UK':   {lat:51.50,lng:-0.12,label:'London, UK',   mapX:40,mapY:22,risk:1},
  'New York,US': {lat:40.71,lng:-74.0,label:'New York, US', mapX:19,mapY:32,risk:1},
  'Dubai,UAE':   {lat:25.20,lng:55.27,label:'Dubai, UAE',   mapX:60,mapY:47,risk:1},
  'Tokyo,JP':    {lat:35.68,lng:139.7,label:'Tokyo, JP',    mapX:85,mapY:37,risk:1},
  'Sydney,AU':   {lat:-33.9,lng:151.2,label:'Sydney, AU',   mapX:88,mapY:72,risk:1},
  'Moscow,RU':   {lat:55.75,lng:37.62,label:'Moscow, RU',   mapX:56,mapY:22,risk:2},
  'Lagos,NG':    {lat:6.52, lng:3.37, label:'Lagos, NG',    mapX:43,mapY:57,risk:2},
};
const CITY_KEYS=Object.keys(CITIES);
const SAFE_CITIES=['Bengaluru,IN','Mumbai,IN','Delhi,IN','Chennai,IN','Hyderabad,IN'];
const WARN_CITIES=['London,UK','New York,US','Dubai,UAE','Tokyo,JP','Sydney,AU'];
const SAFE_MERCHANTS=['Swiggy','Zomato','Flipkart','Amazon India','Ola','Uber','BigBasket','HDFC ATM','Jio Recharge','DMart','BookMyShow','IRCTC','Myntra','PhonePe','Reliance Fresh'];
const WARN_MERCHANTS=['Apple Store','Samsung Store','Booking.com','Airbnb','Expedia'];
const FRAUD_MERCHANTS=['Unknown Merchant','Crypto Exchange','Casino Online','Foreign Wire Transfer','Dark Web Purchase'];