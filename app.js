/* =========================================================
   APP JS FINAL
========================================================= */

let map = L.map('map').setView([0,0],2);

L.tileLayer(
'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
{
attribution:'© OpenStreetMap'
}
).addTo(map);

/* =========================================================
   MARKER CLUSTER
========================================================= */

let markers = L.markerClusterGroup();

map.addLayer(markers);

/* =========================================================
   GLOBAL
========================================================= */

let quakeData = [];

let chart;

let lastAlarmID = null;

let audioEnabled = false;

/* =========================================================
   AUDIO UNLOCK
========================================================= */

function unlockAudio(){

audioEnabled = true;

/* HAPUS LAYER */

document
.getElementById("unlockScreen")
.style.display = "none";

/* SUARA PEMBUKA */

speakIndonesia(
"Audio dashboard gempa telah aktif"
);

}

/* =========================================================
   GANTI THEME
========================================================= */

function changeTheme(){

document.body.className =

document.getElementById("themeSelect")
.value;

}

/* =========================================================
   JAM REALTIME
========================================================= */

function updateClock(){

let now = new Date();

document
.getElementById("dateNow")
.innerText =

now.toLocaleDateString(
"id-ID",
{
weekday:"long",
day:"numeric",
month:"long",
year:"numeric"
}
);

document
.getElementById("timeNow")
.innerText =

now.toLocaleTimeString(
"id-ID"
);

}

setInterval(updateClock,1000);

updateClock();

/* =========================================================
   FORMAT JAM SUARA
========================================================= */

function formatJamIndonesia(date){

let d = new Date(date);

return `
jam ${d.getHours()},
${d.getMinutes()} menit,
${d.getSeconds()} detik
`;

}

/* =========================================================
   FORMAT TANGGAL SUARA
========================================================= */

function formatTanggalIndonesia(date){

let d = new Date(date);

let bulan = [

"Januari",
"Februari",
"Maret",
"April",
"Mei",
"Juni",
"Juli",
"Agustus",
"September",
"Oktober",
"November",
"Desember"

];

return `
${d.getDate()}
${bulan[d.getMonth()]}
${d.getFullYear()}
`;

}

/* =========================================================
   SUARA INDONESIA HALUS
========================================================= */

function speakIndonesia(text){

if(!audioEnabled) return;

speechSynthesis.cancel();

let speech =
new SpeechSynthesisUtterance(text);

speech.lang = "id-ID";

speech.rate = 0.78;

speech.pitch = 1.15;

speech.volume = 1;

let voices =
speechSynthesis.getVoices();

let voice =

voices.find(v=>

v.lang.includes("id") &&

(
v.name.toLowerCase().includes("female")
||
v.name.toLowerCase().includes("google")
||
v.name.toLowerCase().includes("siti")
||
v.name.toLowerCase().includes("zira")
)
)

||

voices.find(v=>
v.lang.includes("id")
);

if(voice){

speech.voice = voice;

}

speechSynthesis.speak(speech);

}

/* =========================================================
   AMBIL NEGARA
========================================================= */

function extractCountry(place){

if(!place) return "Unknown";

return place
.split(",")
.pop()
.trim();

}

/* =========================================================
   ISI FILTER NEGARA
========================================================= */

function fillCountryFilter(){

let select =
document.getElementById("countryFilter");

select.innerHTML =
`<option value="all">
Semua Negara
</option>`;

let countries = new Set();

quakeData.forEach(q=>
countries.add(q.country)
);

[...countries]
.sort()
.forEach(c=>{

select.innerHTML +=
`
<option value="${c}">
${c}
</option>
`;

});

}

/* =========================================================
   LOAD API GEMPA
========================================================= */

async function loadEarthquakeData(){

let time =
document.getElementById("timeFilter")
.value;

let url =
`https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_${time}.geojson`;

let res = await fetch(url);

let data = await res.json();

quakeData = data.features.map(f=>({

id:f.id,

mag:f.properties.mag,

place:f.properties.place,

time:new Date(f.properties.time),

country:
extractCountry(
f.properties.place
),

lat:
f.geometry.coordinates[1],

lon:
f.geometry.coordinates[0]

}));

fillCountryFilter();

applyFilter();

}

/* =========================================================
   FILTER DATA
========================================================= */

function applyFilter(){

let filtered = quakeData;

/* NEGARA */

let country =

document
.getElementById("countryFilter")
.value;

if(country !== "all"){

filtered =
filtered.filter(q=>
q.country === country
);

}

/* TANGGAL */

let start =
document.getElementById("startDate")
.value;

let end =
document.getElementById("endDate")
.value;

if(start && end){

let startDate =
new Date(start);

let endDate =
new Date(end);

filtered =
filtered.filter(q=>

q.time >= startDate &&

q.time <= endDate

);

}

/* UPDATE */

updateStatistics(filtered);

renderChart(filtered);

renderMap(filtered);

renderTop10(filtered);

checkAlarm(filtered);

}

/* =========================================================
   UPDATE STATISTIK
========================================================= */

function updateStatistics(data){

document
.getElementById("totalQuake")
.innerText =
data.length;

let avg = 0;

if(data.length > 0){

avg = (

data.reduce((a,b)=>
a+b.mag,
0
)

/

data.length

).toFixed(2);

}

document
.getElementById("avgMag")
.innerText =
avg;

let max =

data.reduce((a,b)=>

a.mag > b.mag ? a : b,

{mag:0}

);

document
.getElementById("maxMag")
.innerText =
max.mag || "-";

document
.getElementById("maxLocation")
.innerText =
max.place || "-";

if(max.time){

let d =
new Date(max.time);

document
.getElementById("maxTime")
.innerText =

d.toLocaleDateString(
"id-ID",
{
weekday:"long",
day:"numeric",
month:"long",
year:"numeric"
}
)

+

" | "

+

d.toLocaleTimeString(
"id-ID"
);

}

}

/* =========================================================
   CHART FINAL FIX PERFECT
========================================================= */

function renderChart(data){

    // CEGAH DATA KOSONG
    if(!data || data.length === 0){

        if(chart){
            chart.destroy();
        }

        return;
    }

    // SORT DATA
    data.sort((a,b)=>
        new Date(a.time) - new Date(b.time)
    );

    // GROUP PER HARI
    let grouped = {};

    data.forEach(d=>{

        let date =
        new Date(d.time)
        .toLocaleDateString("id-ID",{
            day:"2-digit",
            month:"2-digit"
        });

        if(!grouped[date]){
            grouped[date] = [];
        }

        grouped[date].push(d.mag);

    });

    // LABEL
    let labels = Object.keys(grouped);

    // AVG
    let avgData = labels.map(label=>{

        let arr = grouped[label];

        return Number(
            (
                arr.reduce((a,b)=>a+b,0)
                /
                arr.length
            ).toFixed(2)
        );

    });

    // MAX
    let maxData = labels.map(label=>

        Number(
            Math.max(...grouped[label]).toFixed(2)
        )

    );

    // HAPUS CHART LAMA
    if(chart){
        chart.destroy();
    }

    // CANVAS
    let ctx =
    document.getElementById("quakeChart");

    // BUAT CHART
    chart = new Chart(ctx,{

        type:"line",

        data:{

            labels:labels,

            datasets:[

            {
                label:"Rata-rata",

                data:avgData,

                borderColor:"#3b82f6",

                backgroundColor:
                "rgba(59,130,246,.15)",

                fill:true,

                tension:0.4,

                borderWidth:3,

                pointRadius:3,

                pointHoverRadius:5
            },

            {
                label:"Maksimum",

                data:maxData,

                borderColor:"#ef4444",

                backgroundColor:
                "rgba(239,68,68,.12)",

                fill:true,

                tension:0.4,

                borderWidth:3,

                pointRadius:3,

                pointHoverRadius:5
            }

            ]
        },

        options:{

            responsive:true,

           maintainAspectRatio:true,
           aspectRatio:2,

            animation:false,

            interaction:{
                mode:"index",
                intersect:false
            },

            plugins:{

                legend:{
                    position:"top",

                    labels:{
                        color:"#666",
                        font:{
                            size:13
                        }
                    }
                }

            },

            scales:{

                x:{
                    ticks:{
                        color:"#666"
                    },

                    grid:{
                        display:false
                    }
                },

                y:{

                    beginAtZero:false,

                    min:0,

                    max:10,

                    ticks:{
                        stepSize:1,
                        color:"#666"
                    },

                    grid:{
                        color:"rgba(0,0,0,.05)"
                    }
                }

            }

        }

    });

}

/* =========================================================
   RENDER MAP
========================================================= */

function renderMap(data){

markers.clearLayers();

data.slice(0,500)
.forEach(q=>{

let marker =

L.marker([q.lat,q.lon])

.bindPopup(
`
<b>${q.place}</b>

<br>

🌍 Magnitudo ${q.mag}

<br>

🕒
${new Date(q.time)
.toLocaleString("id-ID")}
`
);

markers.addLayer(marker);

});

}

/* =========================================================
   TOP 10
========================================================= */

function renderTop10(data){

document
.getElementById("top10")
.innerHTML =

[...data]

.sort((a,b)=>
b.mag-a.mag
)

.slice(0,10)

.map(q=>
`
🔥 ${q.place}
| M ${q.mag}
`
)

.join("<br>");

}

/* =========================================================
   ALARM GEMPA
========================================================= */

function checkAlarm(data){

if(!audioEnabled) return;

let max =
data.reduce((a,b)=>

a.mag > b.mag ? a : b,

{mag:0}

);

if(

max.mag > 5 &&

max.id !== lastAlarmID

){

let waktu =
formatJamIndonesia(max.time);

let tanggal =
formatTanggalIndonesia(max.time);

let hari =
new Date(max.time)
.toLocaleDateString(
"id-ID",
{
weekday:"long"
}
);

let text =
`
Perhatian.

Telah terjadi gempa bumi.

Magnitudo
${max.mag}.

Lokasi gempa
di
${max.place}.

Hari
${hari}.

Tanggal
${tanggal}.

Pukul
${waktu}.
`;

speakIndonesia(text);

alert(
`
🚨 GEMPA BESAR

Magnitudo :
${max.mag}

Lokasi :
${max.place}
`
);

lastAlarmID = max.id;

}

}

/* =========================================================
   CHATBOT AI
========================================================= */

function sendMessage(){
    let input = document.getElementById("chatInput");
    let chat = document.getElementById("chatBox");
    let userText = input.value.trim();
    if(!userText) return;

    chat.innerHTML += `<div><b>Kamu:</b> ${userText}</div>`;

    let text = userText.toLowerCase();
    let reply = "Maaf, saya belum memahami pertanyaan. Coba gunakan kata kunci: terbesar, jumlah, rata-rata, lokasi gempa, saran.";

    if(text.includes("terbesar") || text.includes("maksimum")){
        let max = quakeData.reduce((a,b)=> a.mag > b.mag ? a : b, {mag:0});
        reply = `Menurut data terbaru, gempa terbesar tercatat magnitudo ${max.mag} di ${max.place}.`;
    } else if(text.includes("jumlah")){
        reply = `Jumlah gempa dalam data saat ini adalah ${quakeData.length} kejadian.`;
    } else if(text.includes("rata-rata")){
        let avg = 0;
        if(quakeData.length>0) avg = (quakeData.reduce((a,b)=>a+b.mag,0)/quakeData.length).toFixed(2);
        reply = `Rata-rata magnitudo gempa adalah ${avg}.`;
    } else if(text.includes("lokasi")){
        let max = quakeData.reduce((a,b)=> a.mag > b.mag ? a : b, {mag:0});
        reply = `Gempa terbesar berada di ${max.place}.`;
    } else if(text.includes("saran") || text.includes("tindakan")){
        reply = "Saran keselamatan: tetap tenang, jauhi bangunan retak, siapkan tas darurat, dan ikuti info resmi BMKG.";
    }

    chat.innerHTML += `<div><b>AI Gempa:</b> ${reply}</div>`;
    chat.scrollTop = chat.scrollHeight;

    speakIndonesia(reply);
    input.value = "";
}
/* =========================================================
   FULLSCREEN MAP
========================================================= */

document
.getElementById("map")
.addEventListener(
"dblclick",
()=>{

toggleFullscreen(
document.getElementById("map")
);

setTimeout(()=>{
map.invalidateSize();
},500);

}
);

/* =========================================================
   FULLSCREEN CHART
========================================================= */

document
.getElementById("quakeChart")
.addEventListener(
"dblclick",
()=>{

toggleFullscreen(
document.getElementById("quakeChart")
);

}
);

/* =========================================================
   FULLSCREEN
========================================================= */

function toggleFullscreen(el){

if(!document.fullscreenElement){

el.requestFullscreen();

}else{

document.exitFullscreen();

}

}

/* =========================================================
   LOAD PERTAMA
========================================================= */

loadEarthquakeData();