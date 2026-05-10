/// <reference types="p5/global" />


function setup() {
    createCanvas(windowWidth, windowHeight, WEBGL);
    noStroke(); // Отключаем стандартную сетку (каркас) у сферы
}

function draw() {
    background(45, 50, 48); // Темно-серый фон
    sphere(200); // Рисуем сферу радиусом 200 пикселей
}