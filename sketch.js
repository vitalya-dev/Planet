/// <reference types="p5/global" />

let tex;
let stars = [];

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  noStroke(); 
  tex = generateTexture(); 
  
  // Генерируем 800 случайных звезд для фона
  for (let i = 0; i < 800; i++) {
    stars.push({
      x: random(-2000, 2000), // Широкий разброс по X
      y: random(-2000, 2000), // Широкий разброс по Y
      z: random(-3000, -600)  // Размещаем их далеко позади нашей планеты
    });
  }
}

function draw() {
  // Делаем фон более темным, похожим на глубокий космос
  background(15, 18, 25); 
  
  // --- Рисуем звезды ---
  push(); // Изолируем настройки, чтобы они не повлияли на планету
  stroke(255, 255, 255, 200); // Белый цвет с легкой прозрачностью
  strokeWeight(3); // Делаем точки немного крупнее, чтобы их было видно
  for (let i = 0; i < stars.length; i++) {
    // Рисуем каждую звезду по её 3D-координатам
    point(stars[i].x, stars[i].y, stars[i].z);
  }
  pop(); // Возвращаем настройки
  
  // --- Рисуем обводку (она стоит на месте) ---
  push();
  translate(0, 0, -5); 
  fill(35, 40, 38); 
  noStroke(); // Отключаем контур, так как мы включали его для звезд
  circle(0, 0, 430); 
  pop(); 
  
  // --- Освещение (матовое) ---
  ambientLight(180, 180, 180); 
  directionalLight(255, 255, 255, 1, 0.5, -1); 
  
  // --- Вращение сферы ---
  rotateY(frameCount * 0.005); 
  rotateX(frameCount * 0.002);
  
  // Оборачиваем сферу бесшовной текстурой
  noStroke();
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