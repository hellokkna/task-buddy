// Background stars: the two layouts drawn on the screens, measured from the 2x PNGs.

// Shapes copied unchanged from assets/star-1.svg, star-2.svg and star-3.svg.
// They are inlined because a colour cannot be passed to an SVG shown as an image.
const STAR_SHAPES = {
  1: {
    viewBox: "18.9 18.91 25.87 28.84",
    path: "M30.1387 20.3704C27.5877 23.0493 27.424 27.0723 26.1687 27.4948C23.8551 28.2735 23.0909 28.5397 22.0934 28.6324C21.0959 28.725 20.5563 28.9049 20.2865 29.2728C20.0167 29.6408 19.8957 30.2124 20.1093 30.7745C21.0251 33.1837 25.0958 34.9814 24.2846 37.4966C23.9194 38.629 21.8005 46.7493 24.7479 45.7109C27.119 44.8756 30.2738 38.3376 32.6079 39.8541C35.2024 41.5397 39.3775 45.3117 41.9178 43.5252C42.8226 42.8888 36.5233 36.3574 39.5099 33.8024C40.4624 32.9875 41.9466 32.6039 42.9152 31.6207C43.3676 31.1615 43.7689 30.3088 43.3131 30.0782C40.8004 28.8068 36.151 29.3788 35.1834 27.2615C34.1831 25.073 34.0632 21.4505 31.6826 20.1796C31.1798 19.9112 30.5682 19.9194 30.1387 20.3704Z",
  },
  2: {
    viewBox: "52.4 20.87 28.27 26.35",
    path: "M78.774 24.1451C74.8538 24.8257 71.2024 26.1829 70.4604 26.1829C69.9482 26.1829 69.9576 25.6963 69.7206 24.9309C69.5288 24.3114 69.4004 23.5725 68.9699 23.051C68.5394 22.5296 67.8018 21.867 67.4055 22.3051C65.0327 24.928 63.137 27.1303 62.0062 27.227C59.2469 27.4628 54.9522 26.6361 53.6301 28.5583C53.3985 28.8951 53.522 29.5103 53.9214 29.9323C54.7256 30.782 58.9796 30.707 59.3193 34.482L59.3313 34.6156C59.7532 39.3035 60.3751 46.2155 61.3142 45.5975C62.6854 44.6952 64.1813 42.2167 66.3356 40.7196C67.1412 40.1598 67.7134 40.3175 68.6616 40.6344C72.9214 42.0581 75.5055 44.2114 78.1744 43.9905C78.7924 43.9393 79.6651 43.647 79.4915 43.1309C78.5821 40.4269 75.5521 37.9185 75.5585 35.0787C75.5642 32.5666 77.6517 30.2341 78.9729 25.9823C79.2528 25.0815 79.243 24.0637 78.774 24.1451Z",
  },
  3: {
    viewBox: "89.42 21.22 27.33 26.26",
    path: "M101.764 23.9034C100.166 25.9415 100.208 27.9698 98.0181 30.0174C97.4872 30.514 96.2653 30.155 95.6656 30.0174C95.0659 29.8799 94.4305 29.7891 93.8322 29.7905C92.6893 29.8826 91.3303 30.166 90.7665 31.2195C90.4941 31.7284 90.4547 32.3703 90.5877 33.0557C90.8627 34.4737 92.367 35.5761 92.6054 37.0883C92.7855 38.2312 91.5002 39.8963 90.6757 42.8195C90.4941 43.4632 90.4208 44.2951 90.9618 44.2802C94.6478 44.1784 98.9069 40.0491 101.368 41.6202C103.247 42.8195 104.612 45.047 107.743 46.2057C108.479 46.4781 109.386 46.4612 109.198 45.6363C108.094 40.7784 107.344 38.3456 108.289 37.8544C110.591 36.6578 115.746 36.0531 115.067 33.8176C114.789 32.903 113.762 32.5569 112.451 31.9459C111.078 31.3064 105.813 33.2414 105.292 29.5938C105.014 27.6492 104.573 25.5009 104.133 24.4542C103.88 23.853 103.086 22.2171 101.764 23.9034Z",
  },
};

// Each star: shape, colour, centre x, centre y, scale, rotation in degrees.
const STAR_LAYOUTS = {
  wheel: [
    [2, "yellow", 109.96, 4.86, 0.998, 24],
    [1, "sky", 132.82, -2.67, 1, 359.8],
    [3, "green", 150.44, 20.66, 1.002, 344.4],
    [3, "green", 342.64, 36.45, 2.105, 24.7],
    [1, "yellow", 89.89, 57.59, 2.368, 21.4],
    [1, "coral", 46.86, 76.38, 1.001, 359.7],
    [2, "yellow", 296.02, 75.89, 1, 359.9],
    [1, "blue", 222.71, 88.5, 1.462, 21.4],
    [3, "green", 174.8, 105.64, 0.999, 338.9],
    [1, "blue", 357.5, 148.12, 1.891, 341.6],
    [1, "pink", 25.25, 181.94, 1.002, 335.8],
    [3, "green", 9.02, 197.65, 0.999, 24.7],
    [2, "sky", 355.48, 276.68, 1.004, 31.1],
    [2, "yellow", 12.9, 291.52, 0.997, 38.8],
    [1, "pink", 321.62, 301.56, 1.319, 0.1],
    [1, "pink", 67.63, 325.95, 2.249, 359.9],
    [2, "yellow", 358.17, 333.35, 0.997, 324.7],
    [3, "red", 7.9, 346.51, 0.993, 14.6],
    [3, "green", 253.2, 384.7, 1.002, 24.6],
    [1, "sky", 146.06, 390.2, 1.003, 330],
    [1, "yellow", 72.1, 400.78, 0.831, 343.2],
    [2, "yellow", 338.35, 444.5, 1.003, 25.7],
    [1, "sky", 356.72, 474.05, 1.293, 341.5],
    [1, "red", 296.97, 475.32, 1.003, 345.7],
    [2, "yellow", 239.03, 503.64, 2.385, 335.5],
    [1, "blue", 45.91, 514.83, 0.895, 30.1],
  ],
  tasks: [
    [3, "green", 242.1, 4.99, 1, 344.2],
    [1, "yellow", 71.89, 49.59, 2.368, 21.4],
    [1, "blue", 222.71, 88.5, 1.462, 21.4],
    [1, "blue", 365.21, 142.41, 1.886, 319.9],
    [3, "green", 9.02, 197.65, 0.999, 24.7],
    [3, "red", 2.21, 380.01, 1.001, 14.4],
    [1, "red", 296.97, 475.32, 1.003, 345.7],
    [2, "yellow", 56.1, 479.87, 1.408, 10.9],
    [2, "yellow", 226.08, 518.57, 2.379, 335.5],
    [1, "blue", 28.77, 505.64, 0.893, 30.1],
  ],
};

// Settings uses the All Tasks layout. Its screens leave out the blue star
// that would sit behind the "Save a copy…" line.
STAR_LAYOUTS.settings = STAR_LAYOUTS.tasks.filter((star) => star[2] !== 222.71);

// layout is "wheel", "tasks" or "settings".
function createStars(layout) {
  const SVG = "http://www.w3.org/2000/svg";
  const stars = document.createElement("div");
  stars.className = "stars";
  stars.setAttribute("aria-hidden", "true");

  for (const [shape, colour, x, y, scale, rotation] of STAR_LAYOUTS[layout]) {
    const { viewBox, path } = STAR_SHAPES[shape];
    const [, , boxWidth, boxHeight] = viewBox.split(" ").map(Number);
    const width = boxWidth * scale;
    const height = boxHeight * scale;

    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("class", "star");
    svg.setAttribute("viewBox", viewBox);
    svg.style.width = `${width}px`;
    svg.style.height = `${height}px`;
    svg.style.left = `${x - width / 2}px`;
    svg.style.top = `${y - height / 2}px`;
    svg.style.transform = `rotate(${rotation}deg)`;
    svg.style.color = `var(--stars-${colour})`;

    const drawing = document.createElementNS(SVG, "path");
    drawing.setAttribute("d", path);
    drawing.setAttribute("fill", "currentColor");
    svg.append(drawing);
    stars.append(svg);
  }

  return stars;
}

// Every star rocks once around its own centre and comes to rest (D56).
function shakeStars(stars) {
  const swings = { rotate: ["0deg", "8deg", "-8deg", "4deg", "-4deg", "0deg"], easing: readToken("--ease-shake") };
  for (const star of stars.children) animate(star, swings, "--time-shake");
}
