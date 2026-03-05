import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.158/build/three.module.js";

//////////////////////////////////////////////////////
// BASIC SETUP
//////////////////////////////////////////////////////

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

//////////////////////////////////////////////////////
// UNIFORMS
//////////////////////////////////////////////////////

const uniforms = {
  u_time: { value: 0 },
  u_resolution: { value: new THREE.Vector2() },
  u_weatherColor: { value: new THREE.Color(1,1,1) },
  u_targetColor: { value: new THREE.Color(1,1,1) }
};

//////////////////////////////////////////////////////
// FULLSCREEN QUAD (YOUR ORIGINAL ART)
//////////////////////////////////////////////////////

const geometry = new THREE.PlaneGeometry(2, 2);

const material = new THREE.ShaderMaterial({
  uniforms,
  vertexShader: `
    void main(){
      gl_Position = vec4(position,1.0);
    }
  `,
  fragmentShader: `
    precision highp float;

    uniform float u_time;
    uniform vec2 u_resolution;
    uniform vec3 u_weatherColor;

    #define PI 3.14159265
    #define LAYER_DISTANCE 5.0

    mat2 rotate(float r){
      return mat2(cos(r),-sin(r),sin(r),cos(r));
    }

    float hash(float n){
      return fract(sin(n)*43758.5453);
    }

    float get_height(vec2 id,float layer){
      float t=u_time;
      float h=hash(layer)*1000.;

      float o=0.;
      o+=sin((id.x+h)*.2+t)*.3;
      o+=sin((id.y+h)*.2+t)*.3;
      o+=sin((-id.x+id.y+h)*.3+t)*.3;
      o+=sin((id.x+id.y+h)*.3+t)*.4;
      o+=sin((id.x-id.y+h)*.8+t)*.1;
      return o;
    }

    float sdSphere(vec3 p,float r){
      return length(p)-r;
    }

    float map(vec3 p){
      const float xz=.3;
      vec3 s=vec3(xz,LAYER_DISTANCE,xz);
      vec3 id=round(p/s);
      float ho=get_height(id.xz,id.y);
      p.y+=ho;
      p-=s*id;
      return sdSphere(p,smoothstep(1.3,-1.3,ho)*.05+.001);
    }

    void main(){
      vec2 uv=(2.*gl_FragCoord.xy-u_resolution.xy)/u_resolution.y;
      uv.y*=-1.;

      float t=u_time;
      float phase=t*.2;
      float y=sin(phase);
      float ny=smoothstep(-1.,1.,y);

      vec3 ro=vec3(0.,y*LAYER_DISTANCE*.5,-t);
      vec3 rd=normalize(vec3(uv,-1.));

      rd.xy*=rotate(-ny*PI);
      rd.xz*=rotate(sin(t*.5)*.4);

      vec3 col=vec3(0.);
      float d=0.;

      for(int i=0;i<30;i++){
        vec3 p=ro+rd*d;
        float dt=map(p);
        dt=max(dt*(cos(ny*PI*2.)*.3+.5),1e-3);

        col+= (.08/dt)*u_weatherColor;
        d+=dt*.8;
      }

      col=tanh(col*.02);
      gl_FragColor=vec4(col,1.);
    }
  `
});

scene.add(new THREE.Mesh(geometry, material));

//////////////////////////////////////////////////////
// ANIMATION
//////////////////////////////////////////////////////

const clock = new THREE.Clock();

function animate(){
  requestAnimationFrame(animate);

  uniforms.u_time.value = clock.getElapsedTime();
  uniforms.u_resolution.value.set(
    renderer.domElement.width,
    renderer.domElement.height
  );

  uniforms.u_weatherColor.value.lerp(
    uniforms.u_targetColor.value,
    0.05
  );

  renderer.render(scene, camera);
}
animate();

////////////////////////////////////////////////////////
// TEMPERATURE COLOR
////////////////////////////////////////////////////////

function getTemperatureColor(temp){
  if (temp <= -30) return new THREE.Color("#970397");
  else if (temp <= -25) return new THREE.Color("#8b3b92");
  else if (temp <= -20) return new THREE.Color("#d04cd0");
  else if (temp <= -15) return new THREE.Color("#020096");
  else if (temp <= -10) return new THREE.Color("#5766db");
  else if (temp <= 0)  return new THREE.Color("#2784da");
  else if (temp <= 5)  return new THREE.Color("#fcfc75");
  else if (temp <= 10) return new THREE.Color("#fcff51");
  else if (temp <= 15) return new THREE.Color("#ffff00");
  else if (temp <= 20) return new THREE.Color("#fdc945");
  else if (temp <= 25) return new THREE.Color("#dd9c4c");
  else if (temp <= 30) return new THREE.Color("#ffa600");
  else if (temp <= 35) return new THREE.Color("#ff6a00");
  else if (temp <= 40) return new THREE.Color("#ff6262");
  else if (temp <= 45) return new THREE.Color("#d31f1f");
  else return new THREE.Color("#ab0404");
}

////////////////////////////////////////////////////////
// CITY RANGES
////////////////////////////////////////////////////////

const cityTempRanges = {

  // Middle East
  "Dubai": { min: 5, max: 45 },
  "Abu Dhabi": { min: 6, max: 45 },
  "Doha": { min: 7, max: 44 },
  "Riyadh": { min: 2, max: 46 },
  "Kuwait City": { min: 3, max: 47 },
  "Muscat": { min: 10, max: 42 },
  "Tel Aviv": { min: 8, max: 35 },

  // India
  "Bangalore": { min: 12, max: 38 },
  "Mumbai": { min: 18, max: 38 },
  "Delhi": { min: 3, max: 45 },

  // Europe
  "London": { min: -5, max: 32 },
  "Paris": { min: -3, max: 35 },
  "Berlin": { min: -10, max: 35 },
  "Madrid": { min: -2, max: 40 },
  "Rome": { min: 0, max: 38 },
  "Oslo": { min: -15, max: 30 },
  "Stockholm": { min: -15, max: 30 },
  "Moscow": { min: -25, max: 35 },
  "Zurich": { min: -10, max: 33 },
  "Vienna": { min: -10, max: 35 },
  "Amsterdam": { min: -5, max: 30 },
  "Helsinki": { min: -20, max: 30 },
  "Reykjavik": { min: -15, max: 20 },

  // Asia
  "Tokyo": { min: 0, max: 36 },
  "Seoul": { min: -15, max: 35 },
  "Beijing": { min: -15, max: 40 },
  "Bangkok": { min: 20, max: 40 },
  "Singapore": { min: 23, max: 35 },
  "Jakarta": { min: 23, max: 35 },
  "Ulaanbaatar": { min: -30, max: 35 },

  // North America
  "New York": { min: -15, max: 35 },
  "Los Angeles": { min: 5, max: 40 },
  "Chicago": { min: -25, max: 35 },
  "San Francisco": { min: 5, max: 30 },
  "Miami": { min: 15, max: 38 },
  "Toronto": { min: -25, max: 35 },
  "Vancouver": { min: -10, max: 30 },
  "Anchorage": { min: -30, max: 25 },
  "Edmonton": { min: -35, max: 30 },
  "Mexico City": { min: 5, max: 30 },

  // South America
  "Rio de Janeiro": { min: 18, max: 40 },
  "São Paulo": { min: 10, max: 35 },
  "Buenos Aires": { min: 0, max: 38 },
  "Santiago": { min: -2, max: 37 },
  "Lima": { min: 12, max: 30 },

  // Africa
  "Cairo": { min: 5, max: 45 },
  "Cape Town": { min: 5, max: 35 },
  "Nairobi": { min: 10, max: 30 },
  "Johannesburg": { min: 0, max: 35 },
  "Lagos": { min: 22, max: 35 }

};

////////////////////////////////////////////////////////
// RAMP SYSTEM (BLOB VERSION LOGIC)
////////////////////////////////////////////////////////

let activeMinTemp = -30;
let activeMaxTemp = 50;
let liveWeatherTemp = null;
let isDragging = false;

const ramp = document.getElementById("rampContainer");
const rampBar = document.getElementById("rampBar");
const handle = document.getElementById("rampHandle");
const bubble = document.getElementById("rampValue");
const minLabel = document.getElementById("minLabel");
const maxLabel = document.getElementById("maxLabel");

function updateRampGradient(){
  const steps = 40;
  let parts = [];

  for(let i=0;i<=steps;i++){
    const percent = i/steps;
    const temp = activeMinTemp + percent*(activeMaxTemp-activeMinTemp);
    const color = getTemperatureColor(temp);
    parts.push(`${color.getStyle()} ${percent*100}%`);
  }

  rampBar.style.background =
    `linear-gradient(to right, ${parts.join(",")})`;

  minLabel.innerText = activeMinTemp + "°C";
  maxLabel.innerText = activeMaxTemp + "°C";
}

function setSliderFromTemp(temp){
  const rect = ramp.getBoundingClientRect();
  const percent = (temp-activeMinTemp)/(activeMaxTemp-activeMinTemp);
  const x = percent*rect.width;

  handle.style.left = x+"px";
  bubble.style.left = x+"px";
  bubble.innerText = `${Math.round(temp)}°C`;
  bubble.classList.add("show");
}

function updateFromPosition(clientX){
  const rect = ramp.getBoundingClientRect();
  let x = clientX-rect.left;
  x = Math.max(0,Math.min(rect.width,x));

  const percent = x/rect.width;
  const temp = activeMinTemp + percent*(activeMaxTemp-activeMinTemp);

  handle.style.left = x+"px";
  bubble.style.left = x+"px";
  bubble.innerText = `${Math.round(temp)}°C`;
  bubble.classList.add("show");

  uniforms.u_targetColor.value.copy(getTemperatureColor(temp));
}

function snapBackToLiveTemp(){
  if(liveWeatherTemp!==null){
    setSliderFromTemp(liveWeatherTemp);
    uniforms.u_targetColor.value.copy(
      getTemperatureColor(liveWeatherTemp)
    );
  }
}

updateRampGradient();

ramp.addEventListener("mousedown",e=>{
  isDragging=true;
  updateFromPosition(e.clientX);
});

window.addEventListener("mousemove",e=>{
  if(isDragging) updateFromPosition(e.clientX);
});

window.addEventListener("mouseup",()=>{
  if(isDragging){
    isDragging=false;
    snapBackToLiveTemp();
  }
});

////////////////////////////////////////////////////////
// DESKTOP EVENTS
////////////////////////////////////////////////////////

ramp.addEventListener("mousedown", e=>{
  isDragging = true;
  updateFromPosition(e.clientX);
});

window.addEventListener("mousemove", e=>{
  if(isDragging) updateFromPosition(e.clientX);
});

window.addEventListener("mouseup", ()=>{
  if(isDragging){
    isDragging = false;
    snapBackToLiveTemp();
  }
});

////////////////////////////////////////////////////////
// MOBILE TOUCH EVENTS
////////////////////////////////////////////////////////

ramp.addEventListener("touchstart", e=>{
  isDragging = true;
  updateFromPosition(e.touches[0].clientX);
});

window.addEventListener("touchmove", e=>{
  if(isDragging){
    updateFromPosition(e.touches[0].clientX);
    e.preventDefault(); // 🔥 prevents page scrolling
  }
}, { passive: false });

window.addEventListener("touchend", ()=>{
  if(isDragging){
    isDragging = false;
    snapBackToLiveTemp();
  }
});


////////////////////////////////////////////////////////
// WEATHER FETCH
////////////////////////////////////////////////////////

const API_KEY = "454dd264be6d45a8bdb40341262502";
const citySelect = document.getElementById("citySelect");
const tempDisplay = document.getElementById("tempDisplay");

async function fetchWeather(city){

  if(city===""){
    activeMinTemp=-30;
    activeMaxTemp=50;
    liveWeatherTemp=null;
    updateRampGradient();

    handle.style.left="0px";
    bubble.classList.remove("show");

    uniforms.u_targetColor.value.set(1,1,1);
    tempDisplay.innerText="Temperature: -- °C";
    return;
  }

  if(cityTempRanges[city]){
    activeMinTemp=cityTempRanges[city].min;
    activeMaxTemp=cityTempRanges[city].max;
    updateRampGradient();
  }

  const response = await fetch(
    `https://api.weatherapi.com/v1/current.json?key=${API_KEY}&q=${city}`
  );

  const data = await response.json();
  if(data.error) return;

  const temp = data.current.temp_c;
  liveWeatherTemp=temp;

  tempDisplay.innerText=`Temperature: ${temp} °C`;

  uniforms.u_targetColor.value.copy(getTemperatureColor(temp));
  setSliderFromTemp(temp);
}

citySelect.addEventListener("change",e=>{
  fetchWeather(e.target.value);
});


////////////////////////////////////////////////////////
// RESIZE
////////////////////////////////////////////////////////

window.addEventListener("resize",()=>{
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
});