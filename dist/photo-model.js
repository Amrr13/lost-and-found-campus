const assets = new URL('./assets/photo-model/', import.meta.url);
let modelPromise;

function script(name) {
  return new Promise((resolve, reject) => {
    const element = document.createElement('script');
    element.src = new URL(name, assets).href;
    element.onload = resolve;
    element.onerror = () => {
      element.remove();
      reject(new Error(`The photo model could not load ${name}.`));
    };
    document.head.append(element);
  });
}

async function loadModel() {
  if (!globalThis.tf?.loadGraphModel) await script('tf.min.js');
  if (!globalThis.mobilenet?.load) await script('mobilenet.min.js');
  return globalThis.mobilenet.load({
    version: 2,
    alpha: .5,
    modelUrl: new URL('model.json', assets).href,
    inputRange: [0, 1]
  });
}

function getModel() {
  modelPromise ??= loadModel().catch(error => {
    modelPromise = undefined;
    throw error;
  });
  return modelPromise;
}

function modelImage(image) {
  const size = 224;
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  const scale = size / Math.max(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to prepare this image for the photo model.');
  context.fillStyle = '#f8fafc';
  context.fillRect(0, 0, size, size);
  context.drawImage(image, (size - width * scale) / 2, (size - height * scale) / 2, width * scale, height * scale);
  return canvas;
}

export async function learnPhotoFeatures(image) {
  const model = await getModel();
  const input = modelImage(image);
  const output = model.infer(input, true);
  try {
    const [data, classifications] = await Promise.all([output.data(), model.classify(input, 3)]);
    const norm = Math.hypot(...data);
    if (!norm) return null;
    const embedding = Array.from(data, value => Math.round(value / norm * 1024));
    const labels = classifications.map(({ className, probability }) => ({
      name: className,
      probability: Math.round(probability * 1000) / 1000,
    }));
    return { id: 'mobilenet-v2-050-imagenet', embedding, labels };
  } finally {
    output.dispose();
  }
}
