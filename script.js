game.width = 800
game.height = 800

const input = document.getElementById('fileInput');
const ctx = game.getContext('2d')

const scaleSlider = document.getElementById('scaleSlider');
const fovSlider = document.getElementById('fovSlider');
const vertexBox = document.getElementById('vertexCheckbox');
const edgeBox = document.getElementById('edgeCheckbox');
const faceBox = document.getElementById('faceCheckbox');

const fpsDisplay = document.getElementById('fps');

let FOV = 1;
let scale = 1;

let enableVertices = true;
let enableEdges = true;
let enableFaces = true;

let lightDirection = normalize({ x: -1, y: .3, z: 0 });
let ambientLight = 0.1;

scaleSlider.addEventListener('input', () => { scale = Math.pow(10, parseFloat(scaleSlider.value)) });
fovSlider.addEventListener('input', () => { FOV = Math.pow(10, parseFloat(fovSlider.value)) });
vertexBox.addEventListener('change', () => { enableVertices = vertexBox.checked });
edgeBox.addEventListener('change', () => { enableEdges = edgeBox.checked });
faceBox.addEventListener('change', () => { enableFaces = faceBox.checked });

let vertices = [];
let edges = [];
let faces = [];
let normals = [];

function verticesFromOBJ(file) {
	const lines = file.split('\n');
	const vertices = [];
	for (let line of lines) {
		if (line.startsWith('v ')) {
			const parts = line.split(' ');
			const x = parseFloat(parts[1]);
			const y = parseFloat(parts[2]);
			const z = parseFloat(parts[3]);
			vertices.push({ x: x, y: y, z: z });
		}
	}
	return vertices;
}

function edgesFromOBJ(file) {
	const lines = file.split('\n');
	const edges = [];
	for (let line of lines) {
		if (line.startsWith('f ')) {
			const parts = line.split(' ');
			const v1 = parseInt(parts[1].split('/')[0]) - 1;
			const v2 = parseInt(parts[2].split('/')[0]) - 1;
			const v3 = parseInt(parts[3].split('/')[0]) - 1;
			edges.push([v1, v2]);
			edges.push([v2, v3]);
			edges.push([v3, v1]);
		}
	}
	return edges;
}

function facesFromOBJ(file) {
	const lines = file.split('\n');
	const faces = [];
	for (let line of lines) {
		if (line.startsWith('f ')) {
			const parts = line.split(' ');
			const v1 = parseInt(parts[1].split('/')[0]) - 1;
			const v2 = parseInt(parts[2].split('/')[0]) - 1;
			const v3 = parseInt(parts[3].split('/')[0]) - 1;
			const v4 = parts[4] ? parseInt(parts[4].split('/')[0]) - 1 : null;
			faces.push([v1, v2, v3, v4].filter(v => v !== null));

		}
	}
	return faces;
}

function normalsFromOBJ(file) {
	const lines = file.split('\n');
	const normals = [];
	for (let line of lines) {
		if (line.startsWith('vn ')) {
			const parts = line.split(' ');
			const x = parseFloat(parts[1]);
			const y = parseFloat(parts[2]);
			const z = parseFloat(parts[3]);
			normals.push({ x: x, y: y, z: z });
		}
	}
	return normals;
}

function quadsToTriangles(faces) {
	const triangles = [];
	for (let face of faces) {
		if (face.length === 4) {
			triangles.push([face[0], face[1], face[2]]);
			triangles.push([face[0], face[2], face[3]]);
		} else if (face.length === 3) {
			triangles.push(face);
		}
	}
	return triangles;
}


function getFileContents() {
	if (!input || !input.files || input.files.length === 0) {
		return;
	}

	const file = input.files[0];
	const reader = new FileReader();

	reader.onload = function(event) {
		const contents = event.target.result;
		loadModel(contents);
	};

	reader.readAsText(file); // use readAsArrayBuffer or readAsDataURL if needed
}

function loadModel(file) {
	vertices = verticesFromOBJ(file);
	edges = edgesFromOBJ(file);
	faces = quadsToTriangles(facesFromOBJ(file));
	normals = normalsFromOBJ(file);
}

getFileContents();
input.addEventListener('change', getFileContents, false);

window.addEventListener("load", () => {
	loadDefaultModel();
});

function loadDefaultModel() {
	fetch("monkey.obj")
		.then(res => res.arrayBuffer())
		.then(buffer => { loadModel(new TextDecoder().decode(buffer)) })
}
function mapRange(a, b, c, d, value) {
	return (value - a) / (b - a) * (d - c) + c
}

function clamp(min, max, value) {
	return Math.min(Math.max(value, min), max)
}

function dotProduct(a, b) {
	return a.x * b.x + a.y * b.y + a.z * b.z
}

function matrixTransform(v, m) {
	return {
		'x': v.x * m[0][0] + v.y * m[0][1] + v.z * m[0][2] + m[0][3],
		'y': v.x * m[1][0] + v.y * m[1][1] + v.z * m[1][2] + m[1][3],
		'z': v.x * m[2][0] + v.y * m[2][1] + v.z * m[2][2] + m[2][3],
	}
}


function normalize(v) {
	let length = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
	return { 'x': v.x / length, 'y': v.y / length, 'z': v.z / length }
}

function clear(background = 'black') {
	ctx.fillStyle = background
	ctx.fillRect(0, 0, game.width, game.height)
}

function mark(x, y) {
	new_coord = UVtoPix(x, y)
	x = new_coord.x
	y = new_coord.y

	ctx.fillStyle = "green"
	const size = 10
	ctx.fillRect(x - size / 2, y - size / 2, size, size)
}

function line(a, b) {
	a = UVtoPix(a.x, a.y)
	b = UVtoPix(b.x, b.y)

	ctx.strokeStyle = "green"
	ctx.lineWidth = 2
	ctx.beginPath()
	ctx.moveTo(a.x, a.y)
	ctx.lineTo(b.x, b.y)
	ctx.stroke()
}

function face(a, b, c, brightness = 1) {
	let int_value = Math.floor(brightness * 255)
	ctx.fillStyle = `rgba(${int_value},${int_value},${int_value},1)`
	ctx.beginPath()
	const Apix = UVtoPix(a.x, a.y)
	const Bpix = UVtoPix(b.x, b.y)
	const Cpix = UVtoPix(c.x, c.y)
	ctx.moveTo(Apix.x, Apix.y)
	ctx.lineTo(Bpix.x, Bpix.y)
	ctx.lineTo(Cpix.x, Cpix.y)
	ctx.closePath()
	ctx.fill()
}

function calculateNormal(a, b, c) {
	let ab = { 'x': b.x - a.x, 'y': b.y - a.y, 'z': b.z - a.z }
	let ac = { 'x': c.x - a.x, 'y': c.y - a.y, 'z': c.z - a.z }
	let normal = { 'x': ab.y * ac.z - ab.z * ac.y, 'y': ab.z * ac.x - ab.x * ac.z, 'z': ab.x * ac.y - ab.y * ac.x }
	return normalize(normal)
}

function UVtoPix(x, y) {
	const newx = (x + 1) / 2 * game.width
	const newy = (-y + 1) / 2 * game.height
	return { 'x': newx, 'y': newy }
}

function cameraProjection(x, y, z) {
	return { 'x': x / z * FOV, 'y': y / z * FOV }
}

function move(object, offset) {
	let newobject = []

	for (i in object) {
		newobject.push({
			'x': object[i].x * scale + offset.x,
			'y': object[i].y * scale + offset.y,
			'z': object[i].z * scale + offset.z,
		})
	}
	return newobject
}

function getRotationMatrixY(angle) {
	return [
		[Math.cos(angle), 0, Math.sin(angle), 0],
		[0, 1, 0, 0],
		[-Math.sin(angle), 0, Math.cos(angle), 0],
		[0, 0, 0, 1],
	]
}

function rotate(object, matrix) {
	let newobject = []

	for (i in object) {
		newobject.push(matrixTransform(object[i], matrix))
	}
	return newobject
}

function sortFacesByDepth(faces, vertices) {
	let faceDepths = faces.map(face => {
		let zSum = 0
		for (let index of face) {
			zSum += vertices[index].z
		}
		return { face: face, depth: zSum }
	})

	faceDepths.sort((a, b) => b.depth - a.depth)

	return faceDepths.map(fd => fd.face)
}

let angle = 0

let lastTime = 0
let FPS = 0
let deltaTime = 0
const smoothing = 0.9

function update() {
	if (lastTime !== 0) {
		deltaTime = performance.now() - lastTime;
		const currentFPS = 1000 / deltaTime;
		FPS = FPS * smoothing + currentFPS * (1 - smoothing);
	}
	lastTime = performance.now();

	fpsDisplay.textContent = `${FPS.toFixed(0)}`

	angle += 0.001 * deltaTime
	clear()

	let offset = { 'x': 0, 'y': 0, 'z': 3 }
	const rotationMatrix = getRotationMatrixY(angle)
	let rotated_vertices = rotate(vertices, rotationMatrix)
	let moved_vertices = move(rotated_vertices, offset)

	if (enableVertices) {
		for (i in moved_vertices) {
			c = moved_vertices[i]
			let projected = cameraProjection(c.x, c.y, c.z)
			if (c.z > 0) {
				mark(projected.x, projected.y)
			}
		}
	}

	if (enableEdges) {
		for (i in edges) {
			a = moved_vertices[edges[i][0]]
			b = moved_vertices[edges[i][1]]
			let a_projected = cameraProjection(a.x, a.y, a.z)
			let b_projected = cameraProjection(b.x, b.y, b.z)
			if (a.z > 0 && b.z > 0) {
				line(a_projected, b_projected)
			}
		}
	}

	if (enableFaces) {
		faces = sortFacesByDepth(faces, moved_vertices)
		for (i in faces) {
			a = moved_vertices[faces[i][0]]
			b = moved_vertices[faces[i][1]]
			c = moved_vertices[faces[i][2]]
			if (a.z > 0 && b.z > 0 && c.z > 0) {
				let normal = calculateNormal(a, b, c)
				if (dotProduct(normal, a)) {
					let brightness = dotProduct(normal, lightDirection)
					brightness = clamp(ambientLight, 1, brightness)
					let a_projected = cameraProjection(a.x, a.y, a.z)
					let b_projected = cameraProjection(b.x, b.y, b.z)
					let c_projected = cameraProjection(c.x, c.y, c.z)
					face(a_projected, b_projected, c_projected, brightness)
				}
			}
		}
	}
	requestAnimationFrame(update)
}

requestAnimationFrame(update)
