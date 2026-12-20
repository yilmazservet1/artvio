const canvas = document.getElementById("posterCanvas");
const ctx = canvas.getContext("2d");

const controls = {
  format: document.getElementById("formatSelect"),
  title: document.getElementById("titleInput"),
  subtitle: document.getElementById("subtitleInput"),
  brand: document.getElementById("brandInput"),
  titleSize: document.getElementById("titleSize"),
  textColor: document.getElementById("textColor"),
  subtitleColor: document.getElementById("subtitleColor"),
  brandColor: document.getElementById("brandColor"),
  background: document.getElementById("backgroundColor"),
  accent: document.getElementById("accentColor"),
  image: document.getElementById("imageUpload"),
  video: document.getElementById("videoUpload"),
  videoPreview: document.getElementById("posterVideo"),
  videoTimeline: document.getElementById("videoTimeline"),
  videoVolume: document.getElementById("videoVolume"),
  videoScale: document.getElementById("videoScale"),
  videoPositionX: document.getElementById("videoPositionX"),
  videoPositionY: document.getElementById("videoPositionY"),
  fontStyle: document.getElementById("fontStyle"),
  lineSpacing: document.getElementById("lineSpacing"),
  letterSpacing: document.getElementById("letterSpacing"),
  textOpacity: document.getElementById("textOpacity"),
  uppercaseText: document.getElementById("uppercaseText"),
  textShadow: document.getElementById("textShadow"),
  subtitleSize: document.getElementById("subtitleSize"),
  brandSize: document.getElementById("brandSize"),
  imageFit: document.getElementById("imageFit"),
  imageOpacity: document.getElementById("imageOpacity"),
  imagePosition: document.getElementById("imagePosition"),
  backgroundStyle: document.getElementById("backgroundStyle"),
  logo: document.getElementById("logoUpload"),
  logoSize: document.getElementById("logoSize"),
  logoOpacity: document.getElementById("logoOpacity"),
  logoPosition: document.getElementById("logoPosition"),
  shapeColor: document.getElementById("shapeColor"),
  shapeSize: document.getElementById("shapeSize"),
  shapeOpacity: document.getElementById("shapeOpacity"),
  shapeRotation: document.getElementById("shapeRotation"),
  shapePositionX: document.getElementById("shapePositionX"),
  shapePositionY: document.getElementById("shapePositionY"),
  customWidth: document.getElementById("customWidth"),
  customHeight: document.getElementById("customHeight"),
  formatScale: document.getElementById("formatScale"),
  safeArea: document.getElementById("safeAreaToggle"),
  formatGrid: document.getElementById("formatGridToggle")
};

let state = {
  template: "bold",
  uploadedImage: null,
  uploadedImageUrl: null,
  selectedLayer: "title",
  layerColors: {
    title: "#ffffff",
    subtitle: "#ffffff",
    brand: "#ffffff"
  },
  align: "left",
  dragging: null,
  showSelection: true,
  zoom: 1,
  uploadedImageDataUrl: null,
  uploadedVideo: null,
  uploadedVideoUrl: null,
  videoAnimationFrame: null,
  uploadedLogo: null,
  uploadedLogoDataUrl: null,
  designArea: "social",
  shapes: [],
  selectedShapeId: null,
  draggingShape: null,
  draggingVideo: false,
  videoDragStart: null,
  videoDragMoved: false,
  formatScale: 1,
  currentFormatValue: "1080x1080",
  positions: {
    title: { x: 0, y: 0 },
    subtitle: { x: 0, y: 0 },
    brand: { x: 0, y: 0 }
  }
};

function drawUploadedVideo() {
  if (!state.uploadedVideo || state.uploadedVideo.readyState < 2) return;
  const video = state.uploadedVideo;
  const width = canvas.width;
  const height = canvas.height;
  const fit = controls.imageFit.value;
  const positionOffset = Number(controls.imagePosition.value) / 100;
  const videoPositionX = Number(controls.videoPositionX.value) / 100;
  const videoPositionY = Number(controls.videoPositionY.value) / 100;
  const videoScale = Number(controls.videoScale.value) / 100;
  const boxWidth = (state.template === "photo" ? width : width * 0.44) * videoScale;
  const boxHeight = (state.template === "photo" ? height : height * 0.58) * videoScale;
  const scale = fit === "cover"
    ? Math.max(boxWidth / video.videoWidth, boxHeight / video.videoHeight)
    : Math.min(boxWidth / video.videoWidth, boxHeight / video.videoHeight);
  const dw = video.videoWidth * scale;
  const dh = video.videoHeight * scale;
  const baseX = state.template === "photo" ? 0 : width * 0.56;
  const baseY = state.template === "photo" ? 0 : height * 0.18;
  const baseWidth = state.template === "photo" ? width : width * 0.44;
  const baseHeight = state.template === "photo" ? height : height * 0.58;
  const x = baseX + (baseWidth - boxWidth) / 2 + videoPositionX * baseWidth;
  const y = baseY + (baseHeight - boxHeight) / 2 + videoPositionY * baseHeight;

  ctx.save();
  ctx.globalAlpha = Number(controls.imageOpacity.value) / 100;
  ctx.beginPath();
  ctx.rect(x, y, boxWidth, boxHeight);
  ctx.clip();
  ctx.drawImage(
    video,
    x + (boxWidth - dw) / 2 + positionOffset * boxWidth,
    y + (boxHeight - dh) / 2,
    dw,
    dh
  );
  ctx.restore();

  if (state.template === "photo") {
    ctx.fillStyle = "rgba(12, 12, 14, 0.56)";
    ctx.fillRect(0, 0, width, height);
  }
}

function animateVideoFrame() {
  if (!state.uploadedVideo) return;
  render();
  state.videoAnimationFrame = window.requestAnimationFrame(animateVideoFrame);
}

let savedDesigns = [];
let aiSuggestion = null;

function hexToRgba(hex, alpha) {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function fitText(text, maxWidth, startSize, weight = "900") {
  let size = startSize;
  ctx.font = `${weight} ${size}px Arial`;
  while (ctx.measureText(text).width > maxWidth && size > 24) {
    size -= 2;
    ctx.font = `${weight} ${size}px Arial`;
  }
  return size;
}

function getWrappedLines(text, maxWidth, maxLines = 5) {
  const paragraphs = text.split("\n");
  const lines = [];

  paragraphs.forEach((paragraph) => {
    const words = paragraph.trim().split(/\s+/);
    let line = "";
    words.forEach((word) => {
      const testLine = line ? `${line} ${word}` : word;
      if (ctx.measureText(testLine).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = testLine;
      }
    });
    if (line) lines.push(line);
  });

  return lines.slice(0, maxLines);
}

function drawWrappedText(text, x, y, maxWidth, lineHeight, maxLines = 5) {
  const lines = getWrappedLines(text, maxWidth, maxLines);
  lines.forEach((line, index) => {
    ctx.fillText(line, x, y + index * lineHeight);
  });
  return lines.length * lineHeight;
}

function drawBackground() {
  const bg = controls.background.value;
  const accent = controls.accent.value;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (controls.formatGrid.checked) {
    ctx.save();
    ctx.strokeStyle = "rgba(37,99,235,.18)";
    ctx.lineWidth = Math.max(1, canvas.width * 0.0015);
    const gridStep = canvas.width / 6;
    for (let x = gridStep; x < canvas.width; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = gridStep; y < canvas.height; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (controls.safeArea.checked) {
    ctx.save();
    ctx.strokeStyle = "rgba(37,99,235,.75)";
    ctx.lineWidth = Math.max(2, canvas.width * 0.003);
    ctx.setLineDash([canvas.width * 0.018, canvas.width * 0.012]);
    const margin = canvas.width * 0.08;
    ctx.strokeRect(margin, margin, canvas.width - margin * 2, canvas.height - margin * 2);
    ctx.restore();
  }

  if (controls.backgroundStyle.value === "gradient") {
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, bg);
    gradient.addColorStop(1, accent);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else if (controls.backgroundStyle.value === "grid") {
    ctx.strokeStyle = hexToRgba(accent, 0.18);
    ctx.lineWidth = 2;
    const step = canvas.width * 0.08;
    for (let x = 0; x < canvas.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  } else if (controls.backgroundStyle.value === "dots") {
    ctx.fillStyle = hexToRgba(accent, 0.28);
    const step = canvas.width * 0.07;
    for (let x = step / 2; x < canvas.width; x += step) {
      for (let y = step / 2; y < canvas.height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, canvas.width * 0.009, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (state.template === "bold") {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(canvas.width * 0.82, canvas.height * 0.15, canvas.width * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.template === "split") {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(canvas.width * 0.58, 0);
    ctx.lineTo(canvas.width, 0);
    ctx.lineTo(canvas.width, canvas.height);
    ctx.lineTo(canvas.width * 0.32, canvas.height);
    ctx.closePath();
    ctx.fill();
  } else if (state.template === "minimal") {
    ctx.fillStyle = "#f4f4f1";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else if (state.template === "photo") {
    ctx.fillStyle = "#202023";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else if (state.template === "diagonal") {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(canvas.width * 0.45, 0);
    ctx.lineTo(canvas.width, 0);
    ctx.lineTo(canvas.width, canvas.height);
    ctx.lineTo(canvas.width * 0.12, canvas.height);
    ctx.closePath();
    ctx.fill();
  } else if (state.template === "frame") {
    ctx.strokeStyle = accent;
    ctx.lineWidth = canvas.width * 0.035;
    ctx.strokeRect(canvas.width * 0.06, canvas.height * 0.06, canvas.width * 0.88, canvas.height * 0.88);
  } else if (state.template === "badge") {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(canvas.width * 0.78, canvas.height * 0.24, canvas.width * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hexToRgba(accent, 0.22);
    ctx.beginPath();
    ctx.arc(canvas.width * 0.78, canvas.height * 0.24, canvas.width * 0.27, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.template === "quote") {
    ctx.fillStyle = "#f5f7f4";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, canvas.width * 0.045, canvas.height);
    ctx.font = `900 ${canvas.width * 0.22}px Arial`;
    ctx.fillStyle = hexToRgba(accent, 0.22);
    ctx.fillText("“", canvas.width * 0.68, canvas.height * 0.36);
  } else if (state.template === "editorial") {
    ctx.fillStyle = accent;
    ctx.fillRect(canvas.width * 0.68, 0, canvas.width * 0.32, canvas.height);
    ctx.fillStyle = hexToRgba(accent, 0.32);
    ctx.fillRect(canvas.width * 0.68, canvas.height * 0.08, canvas.width * 0.32, canvas.height * 0.045);
    ctx.fillStyle = accent;
    ctx.fillRect(canvas.width * 0.09, canvas.height * 0.84, canvas.width * 0.48, canvas.height * 0.018);
  } else if (state.template === "curve") {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(canvas.width, canvas.height * 0.35);
    ctx.bezierCurveTo(
      canvas.width * 0.56, canvas.height * 0.22,
      canvas.width * 0.58, canvas.height * 0.82,
      canvas.width * 0.86, canvas.height
    );
    ctx.lineTo(canvas.width, canvas.height);
    ctx.closePath();
    ctx.fill();
  } else if (state.template === "cards") {
    ctx.fillStyle = "#f5f7f4";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width * 0.21, canvas.height * 0.17);
    ctx.rotate(-0.09);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width * 0.34, canvas.height * 0.24);
    ctx.restore();
    ctx.save();
    ctx.translate(canvas.width * 0.58, canvas.height * 0.61);
    ctx.rotate(0.07);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, canvas.width * 0.34, canvas.height * 0.24);
    ctx.restore();
  } else if (state.template === "spotlight") {
    const spotlight = ctx.createRadialGradient(
      canvas.width * 0.78, canvas.height * 0.24, 0,
      canvas.width * 0.78, canvas.height * 0.24, canvas.width * 0.42
    );
    spotlight.addColorStop(0, accent);
    spotlight.addColorStop(0.36, hexToRgba(accent, 0.58));
    spotlight.addColorStop(1, hexToRgba(accent, 0));
    ctx.fillStyle = spotlight;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (state.uploadedImage && (state.template === "photo" || state.template === "split")) {
    drawUploadedImage();
  }
  if (state.uploadedVideo && (state.template === "photo" || state.template === "split")) {
    drawUploadedVideo();
  }
}

function drawUploadedImage() {
  if (!state.uploadedImage) return;
  const img = state.uploadedImage;
  const width = canvas.width;
  const height = canvas.height;

  const fit = controls.imageFit.value;
  const positionOffset = Number(controls.imagePosition.value) / 100;
  ctx.save();
  ctx.globalAlpha = Number(controls.imageOpacity.value) / 100;

  if (state.template === "photo") {
    const scale = fit === "cover"
      ? Math.max(width / img.width, height / img.height)
      : Math.min(width / img.width, height / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (width - dw) / 2 + positionOffset * width, (height - dh) / 2, dw, dh);
    ctx.fillStyle = "rgba(12, 12, 14, 0.56)";
    ctx.fillRect(0, 0, width, height);
  } else {
    const boxWidth = width * 0.44;
    const boxHeight = height * 0.58;
    const scale = fit === "cover"
      ? Math.max(boxWidth / img.width, boxHeight / img.height)
      : Math.min(boxWidth / img.width, boxHeight / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const x = width * 0.56;
    const y = height * 0.18;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, boxWidth, boxHeight);
    ctx.clip();
    ctx.drawImage(img, x + (boxWidth - dw) / 2 + positionOffset * boxWidth, y + (boxHeight - dh) / 2, dw, dh);
    ctx.restore();
  }

  ctx.restore();
}

function getShapeLabel(type) {
  return {
    circle: "Daire",
    rectangle: "Dikdörtgen",
    triangle: "Üçgen",
    line: "Çizgi",
    star: "Yıldız",
    heart: "Kalp"
  }[type] || "Şekil";
}

function drawShape(shape) {
    const size = shape.size;
    const half = size / 2;
    ctx.save();
    ctx.translate(shape.x, shape.y);
    ctx.rotate(shape.rotation * Math.PI / 180);
    ctx.globalAlpha = shape.opacity;
    ctx.fillStyle = shape.color;
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = Math.max(8, size * 0.08);
    ctx.lineCap = "round";

    if (shape.type === "circle") {
      ctx.beginPath();
      ctx.arc(0, 0, half, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape.type === "rectangle") {
      ctx.beginPath();
      ctx.roundRect(-half, -half * 0.62, size, size * 0.62, size * 0.08);
      ctx.fill();
    } else if (shape.type === "triangle") {
      ctx.beginPath();
      ctx.moveTo(0, -half);
      ctx.lineTo(half, half);
      ctx.lineTo(-half, half);
      ctx.closePath();
      ctx.fill();
    } else if (shape.type === "line") {
      ctx.beginPath();
      ctx.moveTo(-half, 0);
      ctx.lineTo(half, 0);
      ctx.stroke();
    } else if (shape.type === "star") {
      ctx.beginPath();
      for (let point = 0; point < 10; point += 1) {
        const radius = point % 2 === 0 ? half : half * 0.45;
        const angle = -Math.PI / 2 + point * Math.PI / 5;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (point === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    } else if (shape.type === "heart") {
      ctx.beginPath();
      ctx.moveTo(0, half);
      ctx.bezierCurveTo(-half * 1.25, half * 0.15, -half, -half * 0.72, 0, -half * 0.18);
      ctx.bezierCurveTo(half, -half * 0.72, half * 1.25, half * 0.15, 0, half);
      ctx.fill();
    }

    if (shape.id === state.selectedShapeId) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5;
      ctx.setLineDash([12, 10]);
      ctx.strokeRect(-half - 14, -half - 14, size + 28, size + 28);
    }
    ctx.restore();
}

function drawLogo() {
  if (!state.uploadedLogo) return;
  const image = state.uploadedLogo;
  const maxSize = Number(controls.logoSize.value);
  const scale = Math.min(maxSize / image.width, maxSize / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const padding = canvas.width * 0.065;
  let x = padding;
  let y = padding;

  if (controls.logoPosition.value === "top-right") {
    x = canvas.width - width - padding;
  } else if (controls.logoPosition.value === "bottom-left") {
    y = canvas.height - height - padding;
  } else if (controls.logoPosition.value === "bottom-right") {
    x = canvas.width - width - padding;
    y = canvas.height - height - padding;
  } else if (controls.logoPosition.value === "center") {
    x = (canvas.width - width) / 2;
    y = (canvas.height - height) / 2;
  }

  ctx.save();
  ctx.globalAlpha = Number(controls.logoOpacity.value) / 100;
  ctx.drawImage(image, x, y, width, height);
  ctx.restore();
}

function drawBrand() {
  const brand = controls.brand.value.trim() || "ARTVIO";
  ctx.save();
  ctx.fillStyle = ["minimal", "quote", "cards"].includes(state.template) ? "#18181b" : state.layerColors.brand;
  ctx.font = `800 ${controls.brandSize.value}px Arial`;
  ctx.textAlign = state.align;
  const x = state.positions.brand.x || canvas.width * 0.08;
  const y = state.positions.brand.y || canvas.height * 0.085;
  ctx.fillText(brand.toUpperCase(), x, y);
  ctx.restore();
}

function drawTitle() {
  const rawTitle = controls.title.value.trim();
  const title = controls.uppercaseText.checked ? rawTitle.toUpperCase() : rawTitle;
  const subtitle = controls.subtitle.value.trim();
  const isMinimal = state.template === "minimal";
  const isSplit = state.template === "split";
  const titleColor = ["minimal", "quote", "cards"].includes(state.template) ? "#18181b" : state.layerColors.title;

  ctx.save();
  ctx.fillStyle = titleColor;
  ctx.textAlign = state.align;
  ctx.textBaseline = "top";
  ctx.globalAlpha = Number(controls.textOpacity.value) / 100;
  if (controls.textShadow.checked) {
    ctx.shadowColor = "rgba(0,0,0,.35)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
  }

  const baseSize = Number(controls.titleSize.value);
  const maxWidth = isSplit ? canvas.width * 0.48 : canvas.width * 0.78;
  const style = controls.fontStyle.value;
  const weight = style.includes("italic") ? style.split(" ")[0] : style;
  const size = fitText(title.replace(/\n/g, " "), maxWidth, baseSize, weight);
  ctx.font = `${style.includes("italic") ? "italic" : "normal"} ${weight} ${size}px Arial`;
  ctx.letterSpacing = `${controls.letterSpacing.value}px`;

  let x = state.positions.title.x || canvas.width * (isSplit ? 0.07 : 0.09);
  let y = state.positions.title.y || canvas.height * 0.27;
  if (state.align === "center") x = canvas.width * 0.5;
  if (state.align === "right") x = canvas.width * 0.91;
  const lineHeight = size * (Number(controls.lineSpacing.value) / 100);

  if (!state.positions.title.y && state.template === "photo") y = canvas.height * 0.43;
  if (!state.positions.title.y && isMinimal) y = canvas.height * 0.29;

  drawWrappedText(title, x, y, maxWidth, lineHeight, 5);

  if (subtitle) {
    ctx.fillStyle = ["minimal", "quote", "cards"].includes(state.template) ? "#52525b" : state.layerColors.subtitle;
    ctx.globalAlpha = (Number(controls.textOpacity.value) / 100) * 0.88;
    ctx.font = `600 ${controls.subtitleSize.value}px Arial`;
    const subtitleWidth = isSplit ? canvas.width * 0.42 : canvas.width * 0.68;
    const titleHeight = title.split("\n").length * lineHeight;
    ctx.letterSpacing = "0px";
    const subtitleX = state.positions.subtitle.x || x;
    const subtitleY = state.positions.subtitle.y || (y + titleHeight + 38);
    drawWrappedText(subtitle, subtitleX, subtitleY, subtitleWidth, 48, 3);
  }
  ctx.restore();
}

function drawAccent() {
  if (state.template === "bold") {
    ctx.fillStyle = controls.accent.value;
    ctx.fillRect(canvas.width * 0.09, canvas.height * 0.9, canvas.width * 0.18, 18);
  } else if (state.template === "minimal") {
    ctx.fillStyle = controls.accent.value;
    ctx.beginPath();
    ctx.arc(canvas.width * 0.82, canvas.height * 0.78, canvas.width * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
}

function getLayerBounds(layer) {
  let x;
  let y;
  let width = canvas.width * 0.42;
  let height = canvas.height * 0.12;

  if (layer === "title") {
    const isSplit = state.template === "split";
    const maxWidth = isSplit ? canvas.width * 0.48 : canvas.width * 0.78;
    const style = controls.fontStyle.value;
    const weight = style.includes("italic") ? style.split(" ")[0] : style;
    const size = fitText(controls.title.value.trim().replace(/\n/g, " "), maxWidth, Number(controls.titleSize.value), weight);
    ctx.font = `${style.includes("italic") ? "italic" : "normal"} ${weight} ${size}px Arial`;
    ctx.letterSpacing = `${controls.letterSpacing.value}px`;
    const lines = getWrappedLines(controls.title.value.trim(), maxWidth, 5);
    width = Math.max(...lines.map((line) => ctx.measureText(line).width), 1);
    height = lines.length * size * (Number(controls.lineSpacing.value) / 100);
    x = state.positions.title.x || canvas.width * (isSplit ? 0.07 : 0.09);
    y = state.positions.title.y || canvas.height * 0.27;
    if (!state.positions.title.y && state.template === "photo") y = canvas.height * 0.43;
    if (!state.positions.title.y && state.template === "minimal") y = canvas.height * 0.29;
  } else if (layer === "subtitle") {
    const isSplit = state.template === "split";
    const isMinimal = state.template === "minimal";
    const maxWidth = isSplit ? canvas.width * 0.42 : canvas.width * 0.68;
    const titleMaxWidth = isSplit ? canvas.width * 0.48 : canvas.width * 0.78;
    const titleStyle = controls.fontStyle.value;
    const titleWeight = titleStyle.includes("italic") ? titleStyle.split(" ")[0] : titleStyle;
    const titleSize = fitText(
      controls.title.value.trim().replace(/\n/g, " "),
      titleMaxWidth,
      Number(controls.titleSize.value),
      titleWeight
    );
    const titleLineHeight = titleSize * (Number(controls.lineSpacing.value) / 100);
    const titleY = state.positions.title.y || canvas.height * (isMinimal ? 0.29 : state.template === "photo" ? 0.43 : 0.27);
    const titleHeight = controls.title.value.trim().split("\n").length * titleLineHeight;
    const titleX = state.positions.title.x || canvas.width * (isSplit ? 0.07 : 0.09);
    ctx.font = `600 ${controls.subtitleSize.value}px Arial`;
    ctx.letterSpacing = "0px";
    const lines = getWrappedLines(controls.subtitle.value.trim(), maxWidth, 3);
    width = Math.max(...lines.map((line) => ctx.measureText(line).width), 1);
    height = lines.length * 48;
    x = state.positions.subtitle.x || titleX;
    y = state.positions.subtitle.y || (titleY + titleHeight + 38);
  } else {
    x = state.positions.brand.x || canvas.width * 0.08;
    y = (state.positions.brand.y || canvas.height * 0.085) - 38;
    width = canvas.width * 0.28;
    height = 58;
  }

  if (state.align === "center") x = canvas.width * 0.5 - width / 2;
  if (state.align === "right" && layer !== "brand") x = canvas.width * 0.91 - width;

  return {
    x: x - 18,
    y: y - 18,
    width: width + 36,
    height: height + 36
  };
}

function drawSelectionBox() {
  if (!state.showSelection || state.dragging) return;
  const bounds = getLayerBounds(state.selectedLayer);
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
  ctx.setLineDash([]);
  ctx.restore();
}

function isPointInBounds(x, y, bounds) {
  return x >= bounds.x &&
    x <= bounds.x + bounds.width &&
    y >= bounds.y &&
    y <= bounds.y + bounds.height;
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.letterSpacing = "0px";
  drawBackground();
  drawBrand();
  drawTitle();
  drawAccent();
  drawLogo();
  state.shapes.forEach(drawShape);
  drawSelectionBox();
}

function setFormat(value, resetScale = true) {
  const [width, height] = value.split("x").map(Number);
  state.currentFormatValue = value;
  if (resetScale) {
    controls.formatScale.value = "1";
    state.formatScale = 1;
  }
  const scale = Number(controls.formatScale.value);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  updateFormatSummary(value);
  resizeCanvasContainer();
  render();
}

controls.formatScale.addEventListener("change", () => {
  state.formatScale = Number(controls.formatScale.value);
  setFormat(state.currentFormatValue, false);
});

function updateFormatSummary(value) {
  const option = controls.format.options[controls.format.selectedIndex];
  const name = option ? option.textContent : "Özel Ölçü";
  const [width, height] = value.split("x").map(Number);
  const ratio = width / height;
  const ratioLabel = ratio === 1 ? "Kare" : ratio > 1 ? "Yatay" : "Dikey";
  document.getElementById("formatName").textContent = name;
  document.getElementById("formatDetail").textContent = `${width} × ${height} px · ${ratioLabel}`;
  document.querySelector(".format-icon").textContent = ratio === 1 ? "1:1" : ratio > 1 ? "16:9" : "9:16";
  document.getElementById("customFormat").hidden = value !== "custom";
}

function applyCustomFormat() {
  const width = Math.max(300, Math.min(3000, Number(controls.customWidth.value) || 1080));
  const height = Math.max(300, Math.min(3000, Number(controls.customHeight.value) || 1080));
  controls.customWidth.value = String(width);
  controls.customHeight.value = String(height);
  setFormat(`${width}x${height}`);
  document.getElementById("formatName").textContent = "Özel Ölçü";
  document.getElementById("formatDetail").textContent = `${width} × ${height} px · ${width === height ? "Kare" : width > height ? "Yatay" : "Dikey"}`;
  showToast("Özel ölçü uygulandı");
}

document.getElementById("applyCustomFormat").addEventListener("click", applyCustomFormat);

function getVideoBounds() {
  const width = canvas.width;
  const height = canvas.height;
  const scale = Number(controls.videoScale.value) / 100;
  const boxWidth = width * scale;
  const boxHeight = height * scale;
  const positionX = Number(controls.videoPositionX.value) / 100;
  const positionY = Number(controls.videoPositionY.value) / 100;
  return {
    x: (width - boxWidth) / 2 + positionX * width,
    y: (height - boxHeight) / 2 + positionY * height,
    width: boxWidth,
    height: boxHeight
  };
}

function toggleVideoPlayback() {
  if (!state.uploadedVideo) return;
  if (state.uploadedVideo.paused) {
    state.uploadedVideo.play().catch(() => showToast("Video oynatılamadı"));
  } else {
    state.uploadedVideo.pause();
  }
}

canvas.addEventListener("pointerdown", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);

  const clickedShape = [...state.shapes].reverse().find((shape) => {
    const hitSize = Math.max(shape.size * 0.72, 70);
    return Math.abs(x - shape.x) <= hitSize && Math.abs(y - shape.y) <= hitSize;
  });

  if (clickedShape) {
    state.selectedShapeId = clickedShape.id;
    state.draggingShape = clickedShape.id;
    syncShapeControls();
    renderShapeList();
    canvas.setPointerCapture(event.pointerId);
    render();
    return;
  }

  const hitLayer = ["subtitle", "title", "brand"].find((layer) =>
    isPointInBounds(x, y, getLayerBounds(layer))
  );

  if (hitLayer) {
    selectTextLayer(hitLayer);
    state.dragging = hitLayer;
    canvas.setPointerCapture(event.pointerId);
    render();
  } else if (
    state.uploadedVideo &&
    state.template === "photo" &&
    isPointInBounds(x, y, getVideoBounds())
  ) {
    state.draggingVideo = true;
    state.videoDragStart = {
      pointerX: x,
      pointerY: y,
      positionX: Number(controls.videoPositionX.value),
      positionY: Number(controls.videoPositionY.value)
    };
    state.videoDragMoved = false;
    canvas.setPointerCapture(event.pointerId);
    render();
  } else {
    state.dragging = null;
    render();
  }
});

canvas.addEventListener("pointermove", (event) => {
  if (state.draggingVideo) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    const deltaX = x - state.videoDragStart.pointerX;
    const deltaY = y - state.videoDragStart.pointerY;
    if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
      state.videoDragMoved = true;
    }
    const nextX = state.videoDragStart.positionX + (deltaX / canvas.width) * 100;
    const nextY = state.videoDragStart.positionY + (deltaY / canvas.height) * 100;
    controls.videoPositionX.value = String(Math.max(-50, Math.min(50, Math.round(nextX))));
    controls.videoPositionY.value = String(Math.max(-50, Math.min(50, Math.round(nextY))));
    render();
    return;
  }
  if (state.draggingShape) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    const shape = state.shapes.find((item) => item.id === state.draggingShape);
    if (shape) {
      shape.x = Math.max(0, Math.min(canvas.width, x));
      shape.y = Math.max(0, Math.min(canvas.height, y));
      syncShapeControls();
      render();
    }
    return;
  }
  if (!state.dragging) return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);
  state.positions[state.dragging].x = Math.max(20, Math.min(canvas.width - 20, x));
  state.positions[state.dragging].y = Math.max(20, Math.min(canvas.height - 20, y));
  render();
});

canvas.addEventListener("pointerup", (event) => {
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  state.dragging = null;
  state.draggingShape = null;
  const shouldToggleVideo = state.draggingVideo && !state.videoDragMoved;
  state.draggingVideo = false;
  state.videoDragStart = null;
  state.videoDragMoved = false;
  if (shouldToggleVideo) {
    toggleVideoPlayback();
  }
  render();
});

function resizeCanvasContainer() {
  const container = document.querySelector(".canvas-wrap");
  const area = document.querySelector(".canvas-area");
  if (!container || !area) return;

  const areaRect = area.getBoundingClientRect();
  const horizontalPadding = window.innerWidth <= 820 ? 44 : 68;
  const verticalPadding = window.innerWidth <= 820 ? 44 : 68;
  const maxWidth = Math.max(180, areaRect.width - horizontalPadding);
  const maxHeight = Math.max(180, areaRect.height - verticalPadding);
  const ratio = canvas.width / canvas.height;

  const fitScale = Math.min(maxWidth / canvas.width, maxHeight / canvas.height);
  const baseWidth = canvas.width * fitScale;
  let width = baseWidth * state.zoom;
  let height = width / ratio;

  container.style.aspectRatio = `${canvas.width} / ${canvas.height}`;
  container.style.width = `${Math.floor(width)}px`;
  container.style.height = `${Math.floor(height)}px`;
  container.style.maxWidth = "none";
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    document.querySelector(`[data-panel="${tab.dataset.tab}"]`).classList.add("active");
  });
});

document.querySelectorAll(".template-card").forEach((card) => {
  card.addEventListener("click", () => {
    document.querySelectorAll(".template-card").forEach((item) => item.classList.remove("active"));
    card.classList.add("active");
    state.template = card.dataset.template;
    render();
  });
});

function getSelectedShape() {
    return state.shapes.find((shape) => shape.id === state.selectedShapeId) || null;
}

function syncShapeControls() {
    const shape = getSelectedShape();
    if (!shape) return;
    controls.shapeColor.value = shape.color;
    controls.shapeSize.value = String(shape.size);
    controls.shapeOpacity.value = String(Math.round(shape.opacity * 100));
    controls.shapeRotation.value = String(shape.rotation);
    controls.shapePositionX.value = String(Math.round(shape.x / canvas.width * 100));
    controls.shapePositionY.value = String(Math.round(shape.y / canvas.height * 100));
}

function renderShapeList() {
    const list = document.getElementById("shapeList");
    list.replaceChildren();

    if (!state.shapes.length) {
      const empty = document.createElement("div");
      empty.className = "shape-list-empty";
      empty.textContent = "Henüz şekil eklenmedi.";
      list.appendChild(empty);
      return;
    }

    state.shapes.forEach((shape, index) => {
      const item = document.createElement("div");
      item.className = "shape-list-item";
      item.setAttribute("role", "button");
      item.tabIndex = 0;
      item.classList.toggle("active", shape.id === state.selectedShapeId);
      const icon = document.createElement("span");
      icon.textContent = shape.type === "star" ? "★" : shape.type === "heart" ? "♥" : "●";
      const label = document.createElement("span");
      label.textContent = `${getShapeLabel(shape.type)} ${index + 1}`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.title = "Şekli sil";
      remove.addEventListener("click", (event) => {
        event.stopPropagation();
        state.shapes = state.shapes.filter((itemShape) => itemShape.id !== shape.id);
        state.selectedShapeId = state.shapes[0]?.id ?? null;
        renderShapeList();
        syncShapeControls();
        render();
      });
      item.append(icon, label, remove);
      item.addEventListener("click", () => {
        state.selectedShapeId = shape.id;
        syncShapeControls();
        renderShapeList();
        render();
      });
      item.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          item.click();
        }
      });
      list.appendChild(item);
    });
}

function addShape(type) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const shape = {
      id,
      type,
      x: canvas.width * 0.5,
      y: canvas.height * 0.5,
      size: 180,
      color: controls.shapeColor.value,
      opacity: 1,
      rotation: 0
    };
    state.shapes.push(shape);
    state.selectedShapeId = id;
    syncShapeControls();
    renderShapeList();
    render();
    showToast(`${getShapeLabel(type)} eklendi`);
}

  document.querySelectorAll(".shape-button").forEach((button) => {
    button.addEventListener("click", () => addShape(button.dataset.shape));
  });

  ["shapeColor", "shapeSize", "shapeOpacity", "shapeRotation", "shapePositionX", "shapePositionY"].forEach((controlName) => {
    controls[controlName].addEventListener("input", () => {
      const shape = getSelectedShape();
      if (!shape) return;
      if (controlName === "shapeColor") shape.color = controls.shapeColor.value;
      if (controlName === "shapeSize") shape.size = Number(controls.shapeSize.value);
      if (controlName === "shapeOpacity") shape.opacity = Number(controls.shapeOpacity.value) / 100;
      if (controlName === "shapeRotation") shape.rotation = Number(controls.shapeRotation.value);
      if (controlName === "shapePositionX") shape.x = canvas.width * Number(controls.shapePositionX.value) / 100;
      if (controlName === "shapePositionY") shape.y = canvas.height * Number(controls.shapePositionY.value) / 100;
      render();
    });
  });

  document.getElementById("removeSelectedShape").addEventListener("click", () => {
    if (!state.selectedShapeId) {
      showToast("Seçili şekil yok");
      return;
    }
    state.shapes = state.shapes.filter((shape) => shape.id !== state.selectedShapeId);
    state.selectedShapeId = state.shapes[0]?.id ?? null;
    renderShapeList();
    syncShapeControls();
    render();
  });

  document.getElementById("clearShapes").addEventListener("click", () => {
    state.shapes = [];
    state.selectedShapeId = null;
    renderShapeList();
    render();
    showToast("Şekiller temizlendi");
  });

function filterTemplates() {
    const query = document.getElementById("templateSearch").value.trim().toLowerCase();
    const category = document.getElementById("templateCategory").value;
    document.querySelectorAll(".template-card").forEach((card) => {
      const matchesSearch = card.textContent.toLowerCase().includes(query);
      const matchesCategory = category === "all" || card.dataset.category === category;
      card.classList.toggle("is-hidden", !matchesSearch || !matchesCategory);
    });
}

document.getElementById("templateSearch").addEventListener("input", filterTemplates);
document.getElementById("templateCategory").addEventListener("change", filterTemplates);

document.querySelectorAll(".area-button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".area-button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    state.designArea = button.dataset.area;
    const recommendedFormats = {
      social: "1080x1080",
      campaign: "1200x628",
      brand: "1080x1350",
      event: "1080x1920"
    };
    controls.format.value = recommendedFormats[state.designArea];
    setFormat(controls.format.value);
    showToast(`${button.textContent} formatı seçildi`);
  });
});

document.querySelectorAll(".layer-item").forEach((layer) => {
  layer.addEventListener("click", () => {
    selectTextLayer(layer.dataset.layer);
  });
});

function selectTextLayer(layer) {
  state.selectedLayer = layer;
  document.querySelectorAll(".layer-item").forEach((item) => item.classList.toggle("active", item.dataset.layer === layer));
  document.querySelectorAll(".text-block-card").forEach((item) => item.classList.toggle("active", item.dataset.textLayer === layer));
  if (layer === "title") controls.textColor.value = state.layerColors.title;
  if (layer === "subtitle") controls.subtitleColor.value = state.layerColors.subtitle;
  if (layer === "brand") controls.brandColor.value = state.layerColors.brand;
  render();
}

controls.textColor.addEventListener("input", () => {
  state.layerColors[state.selectedLayer] = controls.textColor.value;
  render();
});

controls.subtitleColor.addEventListener("input", () => {
  state.layerColors.subtitle = controls.subtitleColor.value;
  render();
});

controls.brandColor.addEventListener("input", () => {
  state.layerColors.brand = controls.brandColor.value;
  render();
});

document.querySelectorAll(".text-block-card").forEach((card) => {
  card.addEventListener("pointerdown", () => selectTextLayer(card.dataset.textLayer));
});

document.querySelectorAll(".align-button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".align-button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    state.align = button.dataset.align;

    if (state.selectedLayer === "title") {
      state.positions.title.x = 0;
    } else if (state.selectedLayer === "subtitle") {
      state.positions.subtitle.x = 0;
    } else {
      state.positions.brand.x = 0;
    }
    render();
  });
});

document.querySelectorAll(".palette-button").forEach((palette) => {
  palette.addEventListener("click", () => {
    document.querySelectorAll(".palette-button").forEach((item) => item.classList.remove("active"));
    palette.classList.add("active");
    controls.background.value = palette.dataset.bg;
    controls.accent.value = palette.dataset.accent;
    render();
  });
});

Object.values(controls).forEach((control) => {
  if (control && control !== controls.format && control !== controls.image) {
    control.addEventListener("input", render);
  }
});

controls.format.addEventListener("change", () => {
  if (controls.format.value === "custom") {
    document.getElementById("customFormat").hidden = false;
    document.getElementById("formatName").textContent = "Özel Ölçü";
    document.getElementById("formatDetail").textContent = "Genişlik ve yükseklik belirleyin";
    return;
  }
  setFormat(controls.format.value);
});

controls.image.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Lütfen bir görsel seçin");
    return;
  }

  if (state.uploadedImageUrl) URL.revokeObjectURL(state.uploadedImageUrl);
  state.uploadedImageUrl = null;
  const image = new Image();
  image.onload = () => {
    state.uploadedImage = image;
    render();
  };
  const reader = new FileReader();
  reader.onload = () => {
    state.uploadedImageDataUrl = String(reader.result);
    image.src = state.uploadedImageDataUrl;
  };
  reader.onerror = () => showToast("Görsel okunamadı");
  reader.readAsDataURL(file);
});

controls.video.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("video/")) {
    showToast("Lütfen geçerli bir video seçin");
    return;
  }

  if (state.uploadedVideoUrl) URL.revokeObjectURL(state.uploadedVideoUrl);
  if (state.videoAnimationFrame) window.cancelAnimationFrame(state.videoAnimationFrame);
  state.uploadedVideoUrl = URL.createObjectURL(file);
  const video = controls.videoPreview;
  video.src = state.uploadedVideoUrl;
  video.preload = "auto";
  video.playsInline = true;
  video.muted = true;
  video.volume = 0;
  state.uploadedVideo = video;
  video.addEventListener("loadedmetadata", () => {
    controls.videoTimeline.max = String(video.duration);
    controls.videoTimeline.disabled = false;
    controls.videoVolume.disabled = false;
    controls.videoScale.disabled = false;
    controls.videoPositionX.disabled = false;
    controls.videoPositionY.disabled = false;
    document.getElementById("videoPlayPause").disabled = false;
    document.getElementById("removeVideo").disabled = false;
    document.getElementById("videoStatus").textContent =
      `${file.name} · ${Math.round(video.duration)} sn`;
  });
  video.addEventListener("loadeddata", () => {
    state.uploadedVideo = video;
    state.template = "photo";
    document.querySelectorAll(".template-card").forEach((item) =>
      item.classList.toggle("active", item.dataset.template === "photo")
    );
    render();
  });
  video.addEventListener("canplay", () => {
    state.uploadedVideo = video;
    render();
  });
  video.addEventListener("error", () => {
    showToast("Video biçimi desteklenmiyor");
  });
  video.addEventListener("timeupdate", () => {
    controls.videoTimeline.value = String(video.currentTime);
  });
  video.addEventListener("play", () => {
    document.getElementById("videoPlayPause").textContent = "Duraklat";
    if (state.videoAnimationFrame) window.cancelAnimationFrame(state.videoAnimationFrame);
    animateVideoFrame();
  });
  video.addEventListener("pause", () => {
    document.getElementById("videoPlayPause").textContent = "Oynat";
    if (state.videoAnimationFrame) window.cancelAnimationFrame(state.videoAnimationFrame);
    state.videoAnimationFrame = null;
    render();
  });
  video.addEventListener("ended", () => {
    if (state.videoAnimationFrame) window.cancelAnimationFrame(state.videoAnimationFrame);
    state.videoAnimationFrame = null;
    document.getElementById("videoPlayPause").textContent = "Yeniden oynat";
  });
  video.load();
  showToast("Video yükleniyor");
});

document.getElementById("videoPlayPause").addEventListener("click", () => {
  toggleVideoPlayback();
});

controls.videoTimeline.addEventListener("input", () => {
  if (!state.uploadedVideo) return;
  state.uploadedVideo.currentTime = Number(controls.videoTimeline.value);
  render();
});

controls.videoVolume.addEventListener("input", () => {
  if (!state.uploadedVideo) return;
  const volume = Number(controls.videoVolume.value) / 100;
  state.uploadedVideo.volume = volume;
  state.uploadedVideo.muted = volume === 0;
});

controls.videoScale.addEventListener("input", () => {
  document.getElementById("videoScaleValue").textContent =
    `${controls.videoScale.value}%`;
  render();
});

[controls.videoPositionX, controls.videoPositionY].forEach((control) => {
  control.addEventListener("input", render);
});

document.getElementById("removeVideo").addEventListener("click", () => {
  if (state.videoAnimationFrame) window.cancelAnimationFrame(state.videoAnimationFrame);
  if (state.uploadedVideo) state.uploadedVideo.pause();
  if (state.uploadedVideoUrl) URL.revokeObjectURL(state.uploadedVideoUrl);
  state.uploadedVideo = null;
  state.uploadedVideoUrl = null;
  state.videoAnimationFrame = null;
  controls.videoPreview.removeAttribute("src");
  controls.videoPreview.load();
  controls.video.value = "";
  controls.videoTimeline.value = "0";
  controls.videoTimeline.disabled = true;
  controls.videoVolume.value = "0";
  controls.videoVolume.disabled = true;
  controls.videoScale.value = "100";
  controls.videoScale.disabled = true;
  controls.videoPositionX.value = "0";
  controls.videoPositionX.disabled = true;
  controls.videoPositionY.value = "0";
  controls.videoPositionY.disabled = true;
  document.getElementById("videoScaleValue").textContent = "100%";
  document.getElementById("videoPlayPause").disabled = true;
  document.getElementById("removeVideo").disabled = true;
  document.getElementById("videoStatus").textContent = "Henüz video yüklenmedi";
  render();
  showToast("Video kaldırıldı");
});

controls.logo.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Lütfen geçerli bir logo seçin");
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      state.uploadedLogo = image;
      state.uploadedLogoDataUrl = String(reader.result);
      render();
      showToast("Logo eklendi");
    };
    image.onerror = () => showToast("Logo okunamadı");
    image.src = String(reader.result);
  };
  reader.onerror = () => showToast("Logo okunamadı");
  reader.readAsDataURL(file);
});

document.getElementById("removeLogo").addEventListener("click", () => {
  state.uploadedLogo = null;
  state.uploadedLogoDataUrl = null;
  controls.logo.value = "";
  render();
  showToast("Logo kaldırıldı");
});

document.getElementById("removeImage").addEventListener("click", () => {
  state.uploadedImage = null;
  controls.image.value = "";
  if (state.uploadedImageUrl) URL.revokeObjectURL(state.uploadedImageUrl);
  state.uploadedImageUrl = null;
  state.uploadedImageDataUrl = null;
  render();
});

document.getElementById("newDesign").addEventListener("click", () => {
  controls.title.value = "MARKANIN\nSESİNİ\nDUYUR";
  controls.subtitle.value = "Harekete geçmeye hazır mısın?";
  controls.brand.value = "ARTVIO";
  controls.titleSize.value = "96";
  controls.textColor.value = "#ffffff";
  controls.subtitleColor.value = "#ffffff";
  controls.brandColor.value = "#ffffff";
  controls.background.value = "#0b1f33";
  controls.accent.value = "#2563eb";
  controls.format.value = "1080x1080";
  controls.fontStyle.value = "900";
  controls.lineSpacing.value = "94";
  controls.letterSpacing.value = "-2";
  controls.textOpacity.value = "100";
  controls.uppercaseText.checked = true;
  controls.textShadow.checked = false;
  controls.subtitleSize.value = "38";
  controls.brandSize.value = "34";
  controls.imageFit.value = "cover";
  controls.imageOpacity.value = "100";
  controls.imagePosition.value = "0";
  controls.backgroundStyle.value = "solid";
  controls.logoSize.value = "140";
  controls.logoOpacity.value = "100";
  controls.logoPosition.value = "top-left";
  state.template = "bold";
  state.align = "left";
  state.selectedLayer = "title";
  state.layerColors = {
    title: "#ffffff",
    subtitle: "#ffffff",
    brand: "#ffffff"
  };
  state.showSelection = true;
  state.designArea = "social";
  state.shapes = [];
  state.selectedShapeId = null;
  state.positions = {
    title: { x: 0, y: 0 },
    subtitle: { x: 0, y: 0 },
    brand: { x: 0, y: 0 }
  };
  state.uploadedImage = null;
  state.uploadedImageDataUrl = null;
  if (state.videoAnimationFrame) window.cancelAnimationFrame(state.videoAnimationFrame);
  if (state.uploadedVideo) state.uploadedVideo.pause();
  if (state.uploadedVideoUrl) URL.revokeObjectURL(state.uploadedVideoUrl);
  state.uploadedVideo = null;
  state.uploadedVideoUrl = null;
  state.videoAnimationFrame = null;
  controls.videoPreview.removeAttribute("src");
  controls.videoPreview.load();
  state.uploadedLogo = null;
  state.uploadedLogoDataUrl = null;
  controls.logo.value = "";
  controls.image.value = "";
  controls.video.value = "";
  controls.videoTimeline.value = "0";
  controls.videoTimeline.disabled = true;
  controls.videoVolume.value = "0";
  controls.videoVolume.disabled = true;
  controls.videoScale.value = "100";
  controls.videoScale.disabled = true;
  controls.videoPositionX.value = "0";
  controls.videoPositionX.disabled = true;
  controls.videoPositionY.value = "0";
  controls.videoPositionY.disabled = true;
  document.getElementById("videoScaleValue").textContent = "100%";
  document.getElementById("videoPlayPause").disabled = true;
  document.getElementById("removeVideo").disabled = true;
  document.getElementById("videoStatus").textContent = "Henüz video yüklenmedi";
  document.querySelectorAll(".template-card").forEach((item) => item.classList.toggle("active", item.dataset.template === "bold"));
  document.querySelectorAll(".align-button").forEach((item) => item.classList.toggle("active", item.dataset.align === "left"));
  document.querySelectorAll(".layer-item").forEach((item) => item.classList.toggle("active", item.dataset.layer === "title"));
  document.querySelectorAll(".area-button").forEach((item) => item.classList.toggle("active", item.dataset.area === "social"));
  renderShapeList();
  setFormat("1080x1080");
  showToast("Yeni tasarım hazır");
});

function getCurrentDraft() {
  const title = controls.title.value.trim();
  return {
    title: controls.title.value,
    subtitle: controls.subtitle.value,
    brand: controls.brand.value,
    titleSize: controls.titleSize.value,
    textColor: controls.textColor.value,
    subtitleColor: controls.subtitleColor.value,
    brandColor: controls.brandColor.value,
    background: controls.background.value,
    accent: controls.accent.value,
    format: controls.format.value,
    template: state.template,
    align: state.align,
    fontStyle: controls.fontStyle.value,
    lineSpacing: controls.lineSpacing.value,
    letterSpacing: controls.letterSpacing.value,
    textOpacity: controls.textOpacity.value,
    uppercaseText: controls.uppercaseText.checked,
    textShadow: controls.textShadow.checked,
    subtitleSize: controls.subtitleSize.value,
    brandSize: controls.brandSize.value,
    imageFit: controls.imageFit.value,
    imageOpacity: controls.imageOpacity.value,
    imagePosition: controls.imagePosition.value,
    backgroundStyle: controls.backgroundStyle.value,
    designArea: state.designArea,
    positions: {
      title: { ...state.positions.title },
      subtitle: { ...state.positions.subtitle },
      brand: { ...state.positions.brand }
    },
    uploadedImageDataUrl: state.uploadedImageDataUrl,
    uploadedLogoDataUrl: state.uploadedLogoDataUrl,
    logoSize: controls.logoSize.value,
    logoOpacity: controls.logoOpacity.value,
    logoPosition: controls.logoPosition.value,
    shapes: state.shapes.map((shape) => ({ ...shape })),
    name: title.split("\n")[0] || "Adsız Tasarım"
  };
}

function createThumbnail() {
  const tempCanvas = document.createElement("canvas");
  const ratio = canvas.width / canvas.height;
  tempCanvas.width = 360;
  tempCanvas.height = Math.round(360 / ratio);
  const tempContext = tempCanvas.getContext("2d");
  tempContext.drawImage(canvas, 0, 0, tempCanvas.width, tempCanvas.height);
  return tempCanvas.toDataURL("image/jpeg", 0.72);
}

function persistSavedDesigns() {
  localStorage.setItem("artvio-saved-designs", JSON.stringify(savedDesigns));
}

function saveCurrentDesign() {
  render();
  const previousDesigns = [...savedDesigns];
  const draft = getCurrentDraft();
  draft.id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  draft.createdAt = Date.now();
  state.showSelection = false;
  render();
  draft.thumbnail = createThumbnail();
  state.showSelection = true;
  render();
  savedDesigns.unshift(draft);

  try {
    persistSavedDesigns();
    localStorage.setItem("artvio-design-draft", JSON.stringify(draft));
  } catch (error) {
    savedDesigns = previousDesigns;
    showToast("Tarayıcı depolama alanı dolu");
    console.error("Tasarım kaydedilemedi:", error);
    return;
  }

  renderSavedDesigns();
  showToast("Tasarımlar kaydedildi");
}

function applyDraft(draft, onReady) {
  controls.title.value = draft.title ?? controls.title.value;
  controls.subtitle.value = draft.subtitle ?? controls.subtitle.value;
  controls.brand.value = draft.brand ?? controls.brand.value;
  controls.titleSize.value = draft.titleSize ?? controls.titleSize.value;
  controls.textColor.value = draft.textColor ?? controls.textColor.value;
  controls.subtitleColor.value = draft.subtitleColor ?? "#ffffff";
  controls.brandColor.value = draft.brandColor ?? "#ffffff";
  state.layerColors = {
    title: draft.textColor ?? controls.textColor.value,
    subtitle: draft.subtitleColor ?? controls.subtitleColor.value,
    brand: draft.brandColor ?? controls.brandColor.value
  };
  controls.background.value = draft.background ?? controls.background.value;
  controls.accent.value = draft.accent ?? controls.accent.value;
  controls.format.value = draft.format ?? controls.format.value;
  controls.fontStyle.value = draft.fontStyle ?? "900";
  controls.lineSpacing.value = draft.lineSpacing ?? "94";
  controls.letterSpacing.value = draft.letterSpacing ?? "-2";
  controls.textOpacity.value = draft.textOpacity ?? "100";
  controls.uppercaseText.checked = draft.uppercaseText ?? true;
  controls.textShadow.checked = draft.textShadow ?? false;
  controls.subtitleSize.value = draft.subtitleSize ?? "38";
  controls.brandSize.value = draft.brandSize ?? "34";
  controls.imageFit.value = draft.imageFit ?? "cover";
  controls.imageOpacity.value = draft.imageOpacity ?? "100";
  controls.imagePosition.value = draft.imagePosition ?? "0";
  controls.backgroundStyle.value = draft.backgroundStyle ?? "solid";
  controls.logoSize.value = draft.logoSize ?? "140";
  controls.logoOpacity.value = draft.logoOpacity ?? "100";
  controls.logoPosition.value = draft.logoPosition ?? "top-left";
  state.template = draft.template ?? "bold";
  state.align = draft.align ?? "left";
  state.designArea = draft.designArea ?? "social";
  state.shapes = Array.isArray(draft.shapes) ? draft.shapes.map((shape) => ({ ...shape })) : [];
  state.selectedShapeId = state.shapes[0]?.id ?? null;
  state.showSelection = true;
  state.positions = draft.positions ? {
    title: { ...draft.positions.title },
    subtitle: { ...draft.positions.subtitle },
    brand: { ...draft.positions.brand }
  } : {
    title: { x: 0, y: 0 },
    subtitle: { x: 0, y: 0 },
    brand: { x: 0, y: 0 }
  };

  state.uploadedImage = null;
  state.uploadedImageDataUrl = draft.uploadedImageDataUrl ?? null;
  state.uploadedLogo = null;
  state.uploadedLogoDataUrl = draft.uploadedLogoDataUrl ?? null;
  if (state.uploadedImageDataUrl) {
    const image = new Image();
    image.onload = () => {
      state.uploadedImage = image;
      render();
      if (onReady) onReady();
    };
    image.src = state.uploadedImageDataUrl;
  }
  if (state.uploadedLogoDataUrl) {
    const logo = new Image();
    logo.onload = () => {
      state.uploadedLogo = logo;
      render();
    };
    logo.src = state.uploadedLogoDataUrl;
  }

  document.querySelectorAll(".template-card").forEach((item) => item.classList.toggle("active", item.dataset.template === state.template));
  document.querySelectorAll(".align-button").forEach((item) => item.classList.toggle("active", item.dataset.align === state.align));
  document.querySelectorAll(".area-button").forEach((item) => item.classList.toggle("active", item.dataset.area === state.designArea));
  renderShapeList();
  syncShapeControls();
  setFormat(controls.format.value);
  if (!state.uploadedImageDataUrl && onReady) onReady();
}

function formatSavedDate(timestamp) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(timestamp || Date.now()));
}

function renderSavedDesigns() {
  const list = document.getElementById("savedDesignList");
  list.replaceChildren();

  if (!savedDesigns.length) {
    const empty = document.createElement("div");
    empty.className = "saved-empty";
    empty.textContent = "Henüz kaydedilen tasarım yok. Tasarımınızı hazırlayıp Kaydet butonuna basın.";
    list.appendChild(empty);
    return;
  }

  savedDesigns.forEach((draft) => {
    const card = document.createElement("article");
    card.className = "saved-design-card";

    if (draft.thumbnail) {
      const image = document.createElement("img");
      image.src = draft.thumbnail;
      image.alt = `${draft.name} tasarım önizleme`;
      card.appendChild(image);
    } else {
      const placeholder = document.createElement("div");
      placeholder.className = "saved-design-placeholder";
      placeholder.textContent = draft.name;
      card.appendChild(placeholder);
    }

    const body = document.createElement("div");
    body.className = "saved-design-card-body";
    const title = document.createElement("h3");
    title.textContent = draft.name;
    const date = document.createElement("time");
    date.textContent = formatSavedDate(draft.createdAt);
    const actions = document.createElement("div");
    actions.className = "saved-design-actions";

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.textContent = "Aç";
    openButton.addEventListener("click", () => {
      applyDraft(draft);
      showToast("Tasarım açıldı");
    });

    const downloadButton = document.createElement("button");
    downloadButton.type = "button";
    downloadButton.textContent = "İndir";
    downloadButton.addEventListener("click", () => {
      applyDraft(draft, downloadCanvas);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-design";
    deleteButton.textContent = "×";
    deleteButton.title = "Tasarımları sil";
    deleteButton.addEventListener("click", () => {
      if (!window.confirm("Bu tasarım silinsin mi?")) return;
      savedDesigns = savedDesigns.filter((item) => item.id !== draft.id);
      persistSavedDesigns();
      renderSavedDesigns();
      showToast("Tasarım silindi");
    });

    actions.append(openButton, downloadButton, deleteButton);
    body.append(title, date, actions);
    card.appendChild(body);
    list.appendChild(card);
  });
}

function downloadCanvas() {
  const link = document.createElement("a");
  link.download = `artvio-afis-${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function downloadVideo() {
  if (!state.uploadedVideo || typeof canvas.captureStream !== "function") {
    showToast("Bu tarayıcı video indirmeyi desteklemiyor");
    return;
  }

  const stream = canvas.captureStream(30);
  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5_000_000 });
  const chunks = [];

  recorder.addEventListener("dataavailable", (event) => {
    if (event.data.size) chunks.push(event.data);
  });

  recorder.addEventListener("stop", () => {
    const blob = new Blob(chunks, { type: "video/webm" });
    const link = document.createElement("a");
    link.download = `artvio-video-${Date.now()}.webm`;
    link.href = URL.createObjectURL(blob);
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    stream.getTracks().forEach((track) => track.stop());
    showToast("Video indirildi");
  });

  recorder.start();
  state.uploadedVideo.currentTime = 0;
  state.uploadedVideo.play().catch(() => {
    recorder.stop();
    showToast("Video kaydedilemedi");
  });
  showToast("Video hazırlanıyor...");

  const stopRecording = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  state.uploadedVideo.addEventListener("ended", stopRecording, { once: true });
  window.setTimeout(stopRecording, Math.max(1000, state.uploadedVideo.duration * 1000 + 500));
}

function setZoom(value) {
  state.zoom = Math.max(0.5, Math.min(2, Math.round(value * 20) / 20));
  document.getElementById("zoomValue").textContent = `${Math.round(state.zoom * 100)}%`;
  document.getElementById("zoomOut").disabled = state.zoom <= 0.5;
  document.getElementById("zoomIn").disabled = state.zoom >= 2;
  resizeCanvasContainer();
}

document.getElementById("saveDesign").addEventListener("click", () => {
  saveCurrentDesign();
});

document.getElementById("saveCurrentDesign").addEventListener("click", saveCurrentDesign);

document.getElementById("clearSavedDesigns").addEventListener("click", () => {
  if (!savedDesigns.length) {
    showToast("Kaydedilen tasarım yok");
    return;
  }
  if (!window.confirm("Tüm kaydedilen tasarımlar silinsin mi?")) return;
  savedDesigns = [];
  localStorage.removeItem("artvio-saved-designs");
  localStorage.removeItem("artvio-design-draft");
  localStorage.removeItem("artivo-saved-designs");
  localStorage.removeItem("artivo-design-draft");
  renderSavedDesigns();
  showToast("Kaydedilen tasarımlar temizlendi");
});

document.getElementById("downloadPoster").addEventListener("click", () => {
  render();
  if (state.uploadedVideo) {
    downloadVideo();
  } else {
    downloadCanvas();
    showToast("Afiş indiriliyor");
  }
});

document.getElementById("zoomOut").addEventListener("click", () => setZoom(state.zoom - 0.05));
document.getElementById("zoomIn").addEventListener("click", () => setZoom(state.zoom + 0.05));
document.getElementById("zoomReset").addEventListener("click", () => setZoom(1));
document.getElementById("zoomFit").addEventListener("click", () => setZoom(1));

function showSiteView(target = "home") {
  document.body.classList.add("site-mode");
  document.getElementById("siteView").hidden = false;
  document.getElementById("studioView").hidden = true;
  document.querySelector(".site-nav").hidden = false;
  document.getElementById("openStudio").hidden = false;
  document.querySelectorAll(".studio-action").forEach((item) => item.hidden = true);
  document.querySelectorAll(".site-nav-link").forEach((item) => item.classList.toggle("active", item.dataset.target === target));
  window.setTimeout(() => {
    scrollSiteTo(target);
  }, 0);
}

function scrollSiteTo(targetId) {
  const siteView = document.getElementById("siteView");
  const target = document.getElementById(targetId);
  if (!siteView || !target) return;
  const top = target.getBoundingClientRect().top - siteView.getBoundingClientRect().top + siteView.scrollTop;
  siteView.scrollTo({ top, behavior: "smooth" });
}

function showStudioView() {
  document.body.classList.remove("site-mode");
  document.getElementById("siteView").hidden = true;
  document.getElementById("studioView").hidden = false;
  document.querySelector(".site-nav").hidden = true;
  document.getElementById("openStudio").hidden = true;
  document.querySelectorAll(".studio-action").forEach((item) => item.hidden = false);
  window.setTimeout(() => {
    resizeCanvasContainer();
    render();
  }, 0);
}

document.getElementById("brandHome").addEventListener("click", () => showSiteView("home"));
document.getElementById("openStudio").addEventListener("click", showStudioView);

document.querySelectorAll("[data-target]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = button.dataset.target;
    if (document.getElementById("siteView").hidden) showSiteView(target);
    else {
      document.querySelectorAll(".site-nav-link").forEach((item) => item.classList.toggle("active", item.dataset.target === target));
      scrollSiteTo(target);
    }
  });
});

document.getElementById("contactForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const name = form.get("name");
  const email = form.get("email");
  const message = form.get("message");
  const subject = encodeURIComponent(`ARTVIO web sitesi iletişim - ${name}`);
  const body = encodeURIComponent(`Ad Soyad: ${name}\nE-posta: ${email}\n\n${message}`);
  window.location.href = `mailto:iletisim@artvio.com?subject=${subject}&body=${body}`;
  showToast("E-posta uygulaması açılıyor");
});

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function addAiMessage(text, type = "assistant") {
  const conversation = document.getElementById("aiConversation");
  const message = document.createElement("div");
  message.className = `ai-message ai-message-${type}`;
  message.textContent = text;
  conversation.appendChild(message);
  conversation.scrollTop = conversation.scrollHeight;
}

function createAiSuggestion(prompt) {
  const text = prompt.toLowerCase();
  const suggestion = {
    template: "bold",
    background: "#0b1f33",
    accent: "#2563eb",
    title: "GÜVENİNİZİ\nGÜÇLENDİRİN",
    subtitle: "Kurumsal iletişim çözümleri",
    format: "1080x1080",
    fontStyle: "900",
    summary: "Kurumsal lacivert-mavi kompozisyon"
  };

  if (text.includes("minimal") || text.includes("sade")) {
    suggestion.template = "minimal";
    suggestion.background = "#f5f7fa";
    suggestion.accent = "#2563eb";
    suggestion.title = "SADE\nGÜÇLÜ\nETKİLİ";
    suggestion.subtitle = "Daha az, daha net";
    suggestion.summary = "Minimal açık kurumsal kompozisyon";
  } else if (text.includes("yaratıcı") || text.includes("canlı") || text.includes("enerjik")) {
    suggestion.template = "curve";
    suggestion.background = "#1e40af";
    suggestion.accent = "#38bdf8";
    suggestion.title = "FİKİRİNİ\nHAREKETE GEÇİR";
    suggestion.subtitle = "Yaratıcı ve etkileyici iletişim";
    suggestion.summary = "Canlı mavi yaratıcı kompozisyon";
  } else if (text.includes("kurumsal") || text.includes("güvenilir") || text.includes("profesyonel")) {
    suggestion.template = "editorial";
    suggestion.background = "#0b1f33";
    suggestion.accent = "#2563eb";
    suggestion.title = "GÜVENİNİZİ\nGÜÇLENDİRİN";
    suggestion.subtitle = "Kurumsal iletişim çözümleri";
    suggestion.summary = "Kurumsal lacivert-mavi kompozisyon";
  }

  if (text.includes("kırmızı")) {
    suggestion.background = "#7f1d1d";
    suggestion.accent = "#ef4444";
  } else if (text.includes("mor")) {
    suggestion.background = "#4c1d95";
    suggestion.accent = "#a78bfa";
  } else if (text.includes("yeşil")) {
    suggestion.background = "#0f766e";
    suggestion.accent = "#5eead4";
  } else if (text.includes("siyah")) {
    suggestion.background = "#111827";
    suggestion.accent = "#3b82f6";
  }

  if (text.includes("hikaye") || text.includes("story") || text.includes("reels") || text.includes("tiktok")) {
    suggestion.format = "1080x1920";
  } else if (text.includes("yatay") || text.includes("banner") || text.includes("facebook")) {
    suggestion.format = "1200x628";
  } else if (text.includes("portre")) {
    suggestion.format = "1080x1350";
  }

  const titleMatch = prompt.match(/başlık\s*[:=-]\s*(.+?)(?:\n|$)/i);
  if (titleMatch) suggestion.title = titleMatch[1].trim();

  const subtitleMatch = prompt.match(/alt metin\s*[:=-]\s*(.+?)(?:\n|$)/i);
  if (subtitleMatch) suggestion.subtitle = subtitleMatch[1].trim();

  return suggestion;
}

function generateAiSuggestion(prompt) {
  aiSuggestion = createAiSuggestion(prompt);
  addAiMessage(prompt, "user");
  addAiMessage(
    `${aiSuggestion.summary} öneriyorum. Şablon: ${aiSuggestion.template}, format: ${aiSuggestion.format}.`,
    "assistant"
  );
  document.getElementById("applyAiSuggestion").disabled = false;
}

function applyAiSuggestion() {
  if (!aiSuggestion) return;

  controls.background.value = aiSuggestion.background;
  controls.accent.value = aiSuggestion.accent;
  controls.title.value = aiSuggestion.title;
  controls.subtitle.value = aiSuggestion.subtitle;
  controls.fontStyle.value = aiSuggestion.fontStyle;
  controls.format.value = aiSuggestion.format;
  state.template = aiSuggestion.template;
  state.layerColors.title = "#ffffff";
  state.layerColors.subtitle = "#ffffff";
  state.layerColors.brand = "#ffffff";
  controls.textColor.value = "#ffffff";
  controls.subtitleColor.value = "#ffffff";
  controls.brandColor.value = "#ffffff";

  document.querySelectorAll(".template-card").forEach((item) =>
    item.classList.toggle("active", item.dataset.template === state.template)
  );
  setFormat(controls.format.value);
  render();
  addAiMessage("Öneri tasarıma uygulandı.", "assistant");
  showToast("Yapay zekâ önerisi uygulandı");
}

document.getElementById("aiForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const prompt = document.getElementById("aiPrompt").value.trim();
  if (!prompt) {
    showToast("Lütfen tasarım isteğinizi yazın");
    return;
  }
  generateAiSuggestion(prompt);
  document.getElementById("aiPrompt").value = "";
});

document.querySelectorAll("[data-ai-prompt]").forEach((button) => {
  button.addEventListener("click", () => generateAiSuggestion(button.dataset.aiPrompt));
});

document.getElementById("applyAiSuggestion").addEventListener("click", applyAiSuggestion);

function restoreDraft() {
  const saved = localStorage.getItem("artvio-design-draft");
  if (!saved) return;
  try {
    const draft = JSON.parse(saved);
    applyDraft(draft);
  } catch {
    localStorage.removeItem("artvio-design-draft");
  }

}

function migrateLegacyStorage() {
  const keys = [
    ["artivo-design-draft", "artvio-design-draft"],
    ["artivo-saved-designs", "artvio-saved-designs"]
  ];

  keys.forEach(([legacyKey, currentKey]) => {
    const legacyValue = localStorage.getItem(legacyKey);
    if (legacyValue && !localStorage.getItem(currentKey)) {
      localStorage.setItem(currentKey, legacyValue);
    }
    localStorage.removeItem(legacyKey);
  });
}

function restoreSavedDesigns() {
  const saved = localStorage.getItem("artvio-saved-designs");
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) savedDesigns = parsed;
      else throw new Error("Kaydedilen tasarım verisi geçersiz");
    } catch (error) {
      localStorage.removeItem("artvio-saved-designs");
      console.error("Kaydedilen tasarımlar yüklenemedi:", error);
    }
  }

  if (!savedDesigns.length) {
    const currentDraft = localStorage.getItem("artvio-design-draft");
    if (currentDraft) {
      try {
        const draft = JSON.parse(currentDraft);
        savedDesigns = [{
          ...draft,
          id: `legacy-${Date.now()}`,
          createdAt: Date.now(),
          name: draft.name || draft.title?.split("\n")[0] || "Adsız Tasarım"
        }];
        persistSavedDesigns();
      } catch (error) {
        localStorage.removeItem("artvio-design-draft");
        console.error("Eski tasarım yüklenemedi:", error);
      }
    }
  }

  renderSavedDesigns();
}

migrateLegacyStorage();
restoreDraft();
restoreSavedDesigns();
setFormat(controls.format.value);
window.addEventListener("resize", resizeCanvasContainer);
showSiteView("home");
