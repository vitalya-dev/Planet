/// <reference types="p5/global" />

let tex;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  noStroke(); // Отключаем стандартную сетку (каркас) у сферы
  tex = generateTexture(); // Создаем текстуру один раз при запуске
}

function draw() {
  background(45, 50, 48); // Темно-серый фон
  
  // --- Рисуем обводку ---
  push(); // Изолируем настройки, чтобы они не повлияли на сферу
  translate(0, 0, -5); // Сдвигаем круг на 5 пикселей вглубь экрана (назад)
  fill(35, 40, 38); // Темно-серый, почти черный цвет обводки
  // Радиус сферы 200, значит её диаметр 400. Делаем круг диаметром 430, чтобы края выступали.
  circle(0, 0, 430); 
  pop(); // Возвращаем настройки
  
  // Базовое мягкое освещение всей сцены (чтобы цвета были яркими)
  ambientLight(200, 200, 200); 
  
  // Яркий свет справа, сверху и немного спереди (x, y, z)
  pointLight(255, 255, 255, 250, -100, 300); 
  
  // Настраиваем материал, чтобы он блестел под точечным светом
  specularMaterial(255); // Блик будет белым
  shininess(60); // Резкость блика (чем больше, тем он меньше и четче)
  
  // Оборачиваем сферу нашей текстурой с узорами
  texture(tex);
  
  // Рисуем саму сферу
  sphere(200);
}

function generateTexture() {
  // Создаем виртуальный холст размером 800x800 пикселей
  let pg = createGraphics(800, 800);
  pg.pixelDensity(1);
  pg.loadPixels(); // Готовимся работать с отдельными пикселями
  
  // Палитра цветов, взятая с твоего изображения
  let colorPalette = [
    color(228, 61, 64),   // Красный
    color(244, 137, 73),  // Оранжевый
    color(247, 218, 140), // Желтоватый (кремовый)
    color(58, 143, 143)   // Бирюзовый
  ];

  // Проходимся по каждому пикселю нашего виртуального холста
  for (let x = 0; x < pg.width; x++) {
    for (let y = 0; y < pg.height; y++) {
      // Задаем центр "мишени", смещенный в верхнюю левую часть
      let dx = x - pg.width * 0.3;
      let dy = y - pg.height * 0.3;
      let distance = sqrt(dx * dx + dy * dy);
      
      // Генерируем шум для плавного искажения линий
      let noiseVal = noise(x * 0.004, y * 0.004);
      
      // Формируем волны на основе расстояния и шума
      let rings = sin(distance * 0.015 + noiseVal * 4);
      
      // Преобразуем волну (которая идет от -1 до 1) в индекс массива цветов (от 0 до 3)
      let index = map(rings, -1, 1, 0, colorPalette.length);
      index = constrain(floor(index), 0, colorPalette.length - 1);
      
      let c = colorPalette[index]; // Выбираем цвет
      
      // Вычисляем позицию текущего пикселя и красим его
      let pixelIndex = (x + y * pg.width) * 4;
      pg.pixels[pixelIndex] = red(c);
      pg.pixels[pixelIndex + 1] = green(c);
      pg.pixels[pixelIndex + 2] = blue(c);
      pg.pixels[pixelIndex + 3] = 255; // Делаем цвет полностью непрозрачным
    }
  }
  
  pg.updatePixels(); // Применяем изменения
  return pg; // Возвращаем готовую картинку
}