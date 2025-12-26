game.width = 800
game.height = 600

cube = [
    {'x': 1, 'y': 1, 'z': 1},
    {'x': -1, 'y': 1, 'z': 1},
    {'x': 1, 'y': -1, 'z': 1},
    {'x': -1, 'y': -1, 'z': 1},
    {'x': 1, 'y': 1, 'z': -1},
    {'x': -1, 'y': 1, 'z': -1},
    {'x': 1, 'y': -1, 'z': -1},
    {'x': -1, 'y': -1, 'z': -1},
]

edges = [
    [0,1],
    [1,3],
    [0,2],
    [2,3],
    [4,5],
    [5,7],
    [4,6],
    [6,7],
    [0,4],
    [1,5],
    [2,6],
    [3,7],
]

faces = [
    [0,1,2],
    [3,2,1],
    [6,5,4],
    [5,6,7],   
]

ctx = game.getContext('2d')

function mapRange(a,b,c,d, value){
    let d1 = b - a
    let d2 = d - c
    value -= a
    value /= d1
    value *= d2
    value += c
    return value
}


function clear() {
    ctx.fillStyle = 'black'
    ctx.fillRect(0, 0, game.width, game.height)
}

function mark(x,y){
    new_coord = UVtoPix(x,y)
    x = new_coord.x
    y = new_coord.y

    ctx.fillStyle = "green"
    const size = 10
    ctx.fillRect(x - size/2,y - size/2, size, size)
}

function line(a,b){
    a = UVtoPix(a.x,a.y)
    b = UVtoPix(b.x,b.y)

    ctx.strokeStyle = "green"
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(a.x,a.y)
    ctx.lineTo(b.x,b.y)
    ctx.stroke()
}

function face(a,b,c, brightness = 1){
    let int_value = Math.floor(brightness*255)
    ctx.fillStyle = `rgba(${int_value},${int_value},${int_value},1)`
    ctx.beginPath()
    ctx.moveTo(UVtoPix(a.x,a.y).x, UVtoPix(a.x,a.y).y)
    ctx.lineTo(UVtoPix(b.x,b.y).x, UVtoPix(b.x,b.y).y)
    ctx.lineTo(UVtoPix(c.x,c.y).x, UVtoPix(c.x,c.y).y)
    ctx.closePath()
    ctx.fill()
}

function calculateNormal(a,b,c){
    let ab = {'x': b.x - a.x, 'y': b.y - a.y, 'z': b.z - a.z}
    let ac = {'x': c.x - a.x, 'y': c.y - a.y, 'z': c.z - a.z}
    let normal = {'x': ab.y * ac.z - ab.z * ac.y, 'y': ab.z * ac.x - ab.x * ac.z, 'z': ab.x * ac.y - ab.y * ac.x}
    let length = Math.sqrt(normal.x * normal.x + normal.y * normal.y + normal.z * normal.z)
    normal.x /= length
    normal.y /= length
    normal.z /= length
    return normal
}

function UVtoPix(x, y){
    const newx = (x + 1) / 2 * game.width
    const newy = (y + 1) / 2 * game.height
    return {'x': newx,'y': newy}
}

function cameraProjection(x,y,z){
    return {'x': x/z,'y': y/z}
}

function move(object, offset){
    let newobject = []

    for (i in object){
        newobject.push({
            'x': object[i].x + offset.x,
            'y': object[i].y + offset.y,
            'z': object[i].z + offset.z,
        })
    }
    return newobject
}


function rotateY(object, angle){
    let newobject = []

    for (i in object){
        newobject.push({
            'x': object[i].x * Math.cos(angle) + object[i].z * Math.sin(angle),
            'y': object[i].y,
            'z': -object[i].x * Math.sin(angle) + object[i].z * Math.cos(angle),
        })
    }
    return newobject
}


let angle = 0



function update(){
    angle += 0.01
    clear()

    let offset = {'x': 0, 'y': 0, 'z': 3}
    let rotated_cube = rotateY(cube, angle)
    let moved_cube =  move(rotated_cube, offset)

    for (i in moved_cube){
        c = moved_cube[i]
        let projected = cameraProjection(c.x,c.y,c.z)
        mark(projected.x,projected.y)
    }

    for (i in edges) {
        a = moved_cube[edges[i][0]]
        b = moved_cube[edges[i][1]]
        let a_projected = cameraProjection(a.x,a.y,a.z)
        let b_projected = cameraProjection(b.x,b.y,b.z)
        line(a_projected,b_projected)
    }

    for (i in faces) {
        a = moved_cube[faces[i][0]]
        b = moved_cube[faces[i][1]]
        c = moved_cube[faces[i][2]]
        let a_projected = cameraProjection(a.x,a.y,a.z)
        let b_projected = cameraProjection(b.x,b.y,b.z)
        let c_projected = cameraProjection(c.x,c.y,c.z)
        let normal = calculateNormal(a,b,c)
            let brightness = 0
        if (normal.z < 0){
            brightness = mapRange(-1,1, 0.5,1, normal.x)

        }
        face(a_projected,b_projected,c_projected, brightness)
    }
}

setInterval(update, 1000/60)