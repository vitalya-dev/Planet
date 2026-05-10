/// <reference types="p5/global" />

let tex;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  noStroke(); // Отключаем стандартную сетку (каркас) у сферы
  tex = generateTexture(); // Создаем текстуру один раз при запуске
}

function draw() {
  background(45, 50, 48); // Темно-серый фон
  
  // --- Рисуем обводку (она стоит на месте) ---
  push();
  translate(0, 0, -5); 
  fill(35, 40, 38); 
  circle(0, 0, 430); 
  pop(); 
  
  // --- Освещение (без резкого блика) ---
  // Достаточно яркий базовый свет, чтобы цвета не были слишком темными
  ambientLight(180, 180, 180); 
  // Направленный свет для создания мягкого объема (светит сверху-справа)
  directionalLight(255, 255, 255, 1, 0.5, -1); 
  
  // --- Вращение сферы ---
  // Скорость вращения можно менять, меняя коэффициенты 0.005 и 0.002
  rotateY(frameCount * 0.005); 
  rotateX(frameCount * 0.002);
  
  // Оборачиваем сферу нашей бесшовной текстурой
  texture(tex);
  
  // Рисуем саму сферу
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