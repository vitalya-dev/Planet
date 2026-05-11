/// <reference types="p5/global" />

let tex;
let starShader;
let planetModel;
let ringTexture; 
let ringModel;   
const totalFrames = 1920; // Общее количество кадров для гифки (2 секунды при 60 fps)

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
uniform float u_progress;

// Функция для генерации случайных чисел
float random(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453);
}

// Новая функция для отрисовки отдельного слоя звезд
vec3 drawStars(vec2 uv, float angle, float scale, float wraps, float threshold) {
  vec2 st = uv;
  
  // Линейный сдвиг: вычитаем прогресс, чтобы полет был слева направо.
  // Умножаем на wraps (целое число), чтобы сдвинуть ровно на N "экранов" за цикл.
  st.x -= u_progress * wraps; 
  
  vec2 grid = st * scale; 
  vec2 ipos = floor(grid);
  vec2 fpos = fract(grid);
  
  // МАГИЯ ИДЕАЛЬНОГО ЛУПА ПО ПРЯМОЙ: 
  // Заворачиваем координаты в кольцо. Паттерн звезд будет повторяться.
  vec2 randomPos = vec2(mod(ipos.x, scale), mod(ipos.y, scale));
  
  float r = random(randomPos + scale);
  
  vec3 color = vec3(0.0);
  
  if (r > threshold) { 
    float dist = length(fpos - vec2(0.5));
    if (dist < 0.3) {
      // Используем randomPos вместо ipos, чтобы фазы мерцания тоже идеально зациклились
      float phase = random(randomPos * 17.23) * 6.2831;
      float speed = floor(1.0 + random(randomPos * 93.71) * 5.0);
      float twinkle = sin(angle * speed + phase) * 0.5 + 0.5; 
      
      float glow = smoothstep(0.3, 0.0, dist);
      float core = smoothstep(0.05, 0.0, dist);
      
      float colorRand = random(randomPos + 5.0);
      vec3 starColor;
      if (colorRand < 0.33) {
        starColor = vec3(1.0, 0.2, 0.5); 
      } else if (colorRand < 0.66) {
        starColor = vec3(0.2, 0.9, 1.0); 
      } else {
        starColor = vec3(1.0, 0.9, 0.2); 
      }
      
      color = (starColor * glow * 3.0 + vec3(core) * 2.0) * twinkle; 
    }
  }
  return color;
}

void main() {
  float angle = u_progress * 6.2831853; 
  
  // Туманность теперь никуда не плывет линейно, она просто плавно переливается на месте
  vec2 nebSt = vTexCoord;
  
  float wave1 = sin(nebSt.x * 10.0 + angle * 1.0) * 0.5 + 0.5;
  float wave2 = sin(nebSt.y * 8.0 - angle * 2.0) * 0.5 + 0.5;
  float wave3 = sin((nebSt.x + nebSt.y) * 5.0 + angle * 1.0) * 0.5 + 0.5;
  
  vec3 finalColor = vec3(0.1 + wave1 * 0.3, 0.1 + wave2 * 0.4, 0.3 + wave3 * 0.4);
  
  // --- Накладываем 3 слоя звезд ---
  // Чтобы луп был бесшовным, wraps ДОЛЖНЫ быть целыми числами!
  finalColor += drawStars(vTexCoord, angle, 200.0, 0.0, 0.998); // Дальний (медленный, 1 оборот)
  finalColor += drawStars(vTexCoord, angle, 120.0, 1.0, 0.998); // Средний (2 оборота)
  
  gl_FragColor = vec4(finalColor, 1.0);
}
`;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  noStroke(); 
  tex = generateTexture(); 
  starShader = createShader(vertCode, fragCode);
  
  // Явно создаем и замораживаем геометрию нашей планеты один раз
  planetModel = buildGeometry(function() {
    sphere(200);
  });

  // Генерируем текстуру для колец
  ringTexture = generateRingTexture(); 
  
  // Явно создаем геометрию колец в виде плоского диска с отверстием
  ringModel = buildGeometry(function() {
    let detail = 80; // Количество сегментов (плавность круга)
    let innerRadius = 240; // Отступ от самой планеты (сфера у нас 200)
    let outerRadius = 400; // Внешняя граница колец
    
    noStroke();
    texture(ringTexture); // Накладываем сгенерированную текстуру полос
    
    // Начинаем рисовать ленту из четырехугольников
    beginShape(QUAD_STRIP);
    for (let i = 0; i <= detail; i++) {
      // Вычисляем угол для текущего сегмента
      let angle = map(i, 0, detail, 0, TWO_PI);
      
      // Координаты X и Z для внутренней и внешней точки
      let xInner = cos(angle) * innerRadius;
      let zInner = sin(angle) * innerRadius;
      let xOuter = cos(angle) * outerRadius;
      let zOuter = sin(angle) * outerRadius;
      
      // Текстурная координата U (от 0 до ширины картинки)
      let u = map(i, 0, detail, 0, ringTexture.width); 
      
      // Добавляем внутреннюю точку (Y = 0, так как диск плоский; V = 0)
      vertex(xInner, 0, zInner, u, 0);
      
      // Добавляем внешнюю точку (V = высота картинки)
      vertex(xOuter, 0, zOuter, u, ringTexture.height);
    }
    endShape();
  });
}

function draw() {
  // Вычисляем прогресс от 0.0 до 1.0 для создания идеального цикла
  let progress = (frameCount % totalFrames) / totalFrames;

  background(15, 18, 25); 
  
  // --- СБРОС МАТЕРИАЛОВ ---
  fill(255); 
  
  // --- Рисуем фон космоса с шейдером ---
  push();
  translate(0, 0, -1000);
  shader(starShader); 
  // Передаем наш прогресс вместо бесконечного времени
  starShader.setUniform('u_progress', progress); 
  plane(4000, 4000); 
  pop();
  
  resetShader(); 
  
  // --- ОТДАЛЯЕМ КАМЕРУ ---
  translate(0, 0, -600);
  
  // --- Рисуем обводку ---
  push();
  translate(0, 0, -5); 
  fill(35, 40, 38); 
  noStroke(); 
  circle(0, 0, 430); 
  pop(); 
  
  // --- Освещение ---
  ambientLight(180, 180, 180); 
  directionalLight(255, 255, 255, 1, 0.5, -1); 
  
  // --- Отрисовка планеты ---
  push();
  rotateY(progress * TWO_PI); 
  rotateX(sin(progress * TWO_PI) * 0.2); 
  
  noStroke();
  texture(tex); 
  model(planetModel); 
  pop();

  // --- Отрисовка колец ---
  push();
  // 1. Базовое вращение всей системы (синхронно с планетой)
  rotateY(progress * TWO_PI); 
  // 2. Наклоняем плоскость колец
  rotateX(radians(70)); 
  // 3. Вращаем сами кольца вокруг своей оси
  rotateY(progress * TWO_PI * 2); 
  
  noStroke();
  texture(ringTexture); 
  model(ringModel); 
  pop();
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

// Новая функция для генерации текстуры колец
function generateRingTexture() {
  // Длинная узкая текстура для маппинга по кругу
  let pg = createGraphics(1024, 128); 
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
      // Преобразуем y (радиус) в V-координату
      let v = y / pg.height;
      
      let c;
      let alpha = 0; // Изначально прозрачный

      // Определяем полосы цвета с прозрачностью между ними (похоже на Юпитер)
      if (v > 0.0 && v < 0.2) {
        // Промежуток (альфа 0)
      } else if (v > 0.2 && v < 0.25) {
        c = colorPalette[3]; // Бирюзовый
        alpha = random(50, 150); // Частично прозрачный + пыль
      } else if (v > 0.25 && v < 0.35) {
        // Промежуток
      } else if (v > 0.35 && v < 0.45) {
        c = colorPalette[0]; // Красный
        alpha = random(100, 200); // Плотный + пыль
      } else if (v > 0.45 && v < 0.55) {
        // Промежуток
      } else if (v > 0.55 && v < 0.65) {
        c = colorPalette[1]; // Оранжевый
        alpha = random(80, 180); // Пыль
      } else if (v > 0.65 && v < 0.75) {
        // Промежуток
      } else if (v > 0.75 && v < 0.85) {
        c = colorPalette[2]; // Желтоватый
        alpha = random(120, 220); // Плотный + пыль
      } else if (v > 0.85 && v < 1.0) {
        // Промежуток
      }

      // Добавляем случайную пыль (иногда пиксель полностью прозрачный)
      if (alpha > 0 && random(100) < 90) {
        alpha = 0; 
      }

      // Если есть цвет, красим пиксель
      if (c) {
        let pixelIndex = (x + y * pg.width) * 4;
        pg.pixels[pixelIndex] = red(c);
        pg.pixels[pixelIndex + 1] = green(c);
        pg.pixels[pixelIndex + 2] = blue(c);
        pg.pixels[pixelIndex + 3] = alpha; 
      }
    }
  }
  
  pg.updatePixels(); 
  return pg; 
}