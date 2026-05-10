/// <reference types="p5/global" />

let tex;
let starShader;

const vertCode = `
precision highp float;
attribute vec3 aPosition;
attribute vec2 aTexCoord;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
varying vec2 vTexCoord;

void main() {
  vTexCoord = aTexCoord;
  gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
}
`;

const fragCode = `
precision highp float;
varying vec2 vTexCoord;
uniform float u_time;

void main() {
  vec2 st = vTexCoord;
  st.x += u_time * 0.01; 
  vec2 grid = st * 150.0; 
  vec2 ipos = floor(grid);
  vec2 fpos = fract(grid);
  
  // Вычисляем случайное число прямо здесь для 100% совместимости
  float r = fract(sin(dot(ipos, vec2(12.9898, 78.233))) * 43758.5453);
  
  vec3 color = vec3(0.06, 0.07, 0.1); 
  if (r > 0.95) { 
    float dist = length(fpos - vec2(0.5));
    if (dist < 0.2) {
      float twinkle = sin(u_time * 3.0 + r * 100.0) * 0.5 + 0.5;
      color = vec3(0.7 + 0.3 * twinkle); 
    }
  }
  gl_FragColor = vec4(color, 1.0);
}
`;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  noStroke(); 
  tex = generateTexture(); 
  
  // Создаем и компилируем наш шейдер
  starShader = createShader(vertCode, fragCode);
}

function draw() {
  background(15, 18, 25); 
  
  // --- СБРОС МАТЕРИАЛОВ (Моем кисточку) ---
  // Явно отключаем текстуру, оставшуюся с предыдущего кадра
  fill(255); 
  
  // --- Рисуем фон космоса с шейдером ---
  push();
  translate(0, 0, -1000);
  shader(starShader); 
  starShader.setUniform('u_time', millis() / 1000.0);
  plane(4000, 4000); 
  pop();
  
  // Обязательно выключаем шейдер, чтобы он не сломал планету
  resetShader(); 
  
  // --- Рисуем обводку ---
  push();
  translate(0, 0, -5); 
  fill(35, 40, 38); // Здесь кисточка макается в темно-серый цвет
  noStroke(); 
  circle(0, 0, 430); 
  pop(); 
  
  // --- Освещение ---
  ambientLight(180, 180, 180); 
  directionalLight(255, 255, 255, 1, 0.5, -1); 
  
  // --- Вращение сферы ---
  rotateY(frameCount * 0.005); 
  rotateX(frameCount * 0.002);
  
  // --- Накладываем текстуру ТОЛЬКО на сферу ---
  noStroke();
  texture(tex); // Снова берем текстуру только перед самой сферой
  sphere(200);
}

function generateTexture() {
  // Для сфер лучше всего использовать текстуры с пропорциями 2:1
  let pg = createGraphics(800, 400);
  pg.pixelDensity(1);
  pg.loadPixels();
  
  let colorPalette = [
    color(228, 61, 64),   // Красный
    color(244, 137, 73),  // Оранжевый
    color(247, 218, 140), // Желтоватый
    color(58, 143, 143)   // Бирюзовый
  ];

  for (let x = 0; x < pg.width; x++) {
    for (let y = 0; y < pg.height; y++) {
      // Преобразуем координаты X и Y в углы (от 0 до 1)
      let u = x / pg.width;
      let v = y / pg.height;
      
      // Вычисляем углы для сферы (долгота и широта)
      let theta = u * TWO_PI; 
      let phi = v * PI;       

      // Переводим углы в 3D координаты на поверхности сферы
      let nx = sin(phi) * cos(theta);
      let ny = sin(phi) * sin(theta);
      let nz = cos(phi);

      // Точка, откуда будут расходиться кольца (наш "центр" завихрений)
      let cx = 0.5;
      let cy = -0.5;
      let cz = 0.7;

      // Вычисляем расстояние в 3D-пространстве
      let distance = sqrt((nx - cx) * (nx - cx) + (ny - cy) * (ny - cy) + (nz - cz) * (nz - cz));
      
      // Генерируем 3D-шум Перлина (добавляем 10, чтобы избежать симметрии координат)
      let noiseVal = noise(nx * 1.5 + 10, ny * 1.5 + 10, nz * 1.5 + 10);
      
      // Формируем волны
      let rings = sin(distance * 6 + noiseVal * 4);
      
      // Переводим значение волны в индекс цвета
      let index = map(rings, -1, 1, 0, colorPalette.length);
      index = constrain(floor(index), 0, colorPalette.length - 1);
      
      let c = colorPalette[index]; 
      
      // Красим пиксель
      let pixelIndex = (x + y * pg.width) * 4;
      pg.pixels[pixelIndex] = red(c);
      pg.pixels[pixelIndex + 1] = green(c);
      pg.pixels[pixelIndex + 2] = blue(c);
      pg.pixels[pixelIndex + 3] = 255; 
    }
  }
  
  pg.updatePixels(); 
  return pg; 
}