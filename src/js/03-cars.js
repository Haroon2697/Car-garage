/* figures are the makers' published ones; lengths, widths and wheelbases in millimetres */
const FLAT=c=>c>3,HALF=(n)=>c=>c>n/2;
const INFO=[
 {id:'911',tab:'911',name:'Carrera 4S',brand:'Porsche',owner:'Porsche AG',marks:'Porsche and 911',gen:'the 991 generation',header:'911 fan project',
  top:299,len:4491,wid:1852,wb:2450,height:'1,296 mm',power:'400 PS',sprint:['0 to 100 km/h, manual','4.5 s'],paint:0,
  stance:['Sits low.\nStands wide.'],heading:'Six, lying flat.',blurb:'3.8 litres behind the rear axle.',
  motor:{order:[1,6,2,4,3,5],banks:2,angle:180,at:[-1.74,.62],front:false,res:[95,330,1150],pipe:5.2,bright:1,bankB:FLAT},
  credit:['(FREE) Porsche 911 Carrera 4S','https://sketchfab.com/3d-models/free-porsche-911-carrera-4s-d01b254483794de3819786d93e0e1ebf','Lionsharp Studios','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/','Simplified, front wheels straightened, badges and plates removed.']},
 {id:'f40',tab:'F40',name:'F40',brand:'Ferrari',owner:'Ferrari S.p.A.',marks:'Ferrari and F40',gen:'the F40 of 1987',header:'F40 fan project',
  top:324,len:4358,wid:1970,wb:2450,height:'1,124 mm',power:'478 PS',sprint:['0 to 100 km/h','4.1 s'],paint:0,
  stance:['Wedge and wing.'],heading:'Eight, with two turbos.',blurb:'2.9 litres of V8 behind the seats.',
  motor:{order:[1,5,3,7,4,8,2,6],banks:2,angle:90,at:[-1.0,.5],front:false,turbo:true,res:[125,470,1750],pipe:3.6,bright:1.25,bankB:HALF(8)},
  credit:['Ferrari f40','https://sketchfab.com/3d-models/ferrari-f40-52a66c41cfcd4f999fb1b1c49bf24d70','Black Snow','CC BY 4.0','https://creativecommons.org/licenses/by/4.0/','Simplified, recoloured, logos removed.']},
 {id:'m4',tab:'M4 CSL',name:'M4 CSL',brand:'BMW',owner:'BMW AG',marks:'BMW and M4',gen:'the G82 M4 CSL',header:'M4 CSL fan project',
  top:307,len:4794,wid:1887,wb:2857,height:'1,385 mm',power:'550 PS',sprint:['0 to 100 km/h','3.7 s'],paint:1,
  stance:['Long nose.\nShort tail.'],heading:'Six, in a line.',blurb:'3.0 litres with two turbos, under the bonnet.',
  motor:{order:[1,5,3,6,2,4],banks:1,angle:0,at:[1.45,.55],front:true,turbo:true,res:[88,290,980],pipe:6,bright:.85,bankB:c=>c>3},
  credit:['BMW m4 CSL 2023','https://sketchfab.com/3d-models/bmw-m4-csl-2023-26d05968e63b4fc28205cbb9abb0ea41','Black Snow','CC BY 4.0','https://creativecommons.org/licenses/by/4.0/','Simplified, recoloured, badges removed.']},
 {id:'centenario',tab:'Centenario',name:'Centenario',brand:'Lamborghini',owner:'Automobili Lamborghini S.p.A.',marks:'Lamborghini and Centenario',gen:'the Centenario of 2016',header:'Centenario fan project',
  top:350,len:4924,wid:2062,wb:2700,height:'1,143 mm',power:'770 PS',sprint:['0 to 100 km/h','2.8 s'],paint:2,
  stance:['Forty were built.'],heading:'Twelve, in a V.',blurb:'6.5 litres of V12 ahead of the rear axle.',
  motor:{order:[1,7,4,10,2,8,6,12,3,9,5,11],banks:2,angle:60,at:[-.95,.5],front:false,res:[150,620,2300],pipe:2.9,bright:1.4,bankB:HALF(12)},
  credit:['Lamborghini Centenario LP-770 Interior SDC','https://sketchfab.com/3d-models/lamborghini-centenario-lp-770-interior-sdc-d679af35b5694301a185c7454a700c73','SDC PERFORMANCE','CC BY 4.0','https://creativecommons.org/licenses/by/4.0/','Simplified, recoloured, front wheels straightened, logos removed.']}];
