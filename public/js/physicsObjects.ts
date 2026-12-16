const droneImage = new Image()
droneImage.src = 'img/physicsObjects/drone.png'

const flashImage = new Image()
flashImage.src = 'img/physicsObjects/flash.png'

const smokeImage = new Image() //! Needs new image
smokeImage.src = 'img/physicsObjects/smoke.png'

const grenadeImage = new Image()
grenadeImage.src = 'img/physicsObjects/grenade.png'

const impactImage = new Image()
impactImage.src = 'img/physicsObjects/impact.png'

const candelaImage = new Image() //! Needs new image
candelaImage.src = 'img/physicsObjects/candela.png'

const nitroImage = new Image()
nitroImage.src = 'img/physicsObjects/nitro.png'

const z8Image = new Image()
z8Image.src = 'img/physicsObjects/z8.png'

const grzmotImage = new Image()
grzmotImage.src = 'img/physicsObjects/grzmot.png'

const blackEyeImage = new Image()
blackEyeImage.src = 'img/physicsObjects/blackEye.png'

function scaleImage(image: HTMLImageElement, scale: number) {
    const applyScale = () => {
        image.width = image.naturalWidth * scale
        image.height = image.naturalHeight * scale
    }

    if (image.complete && image.naturalWidth > 0) {
        applyScale()
    } else {
        image.addEventListener('load', applyScale, { once: true })
    }
}

scaleImage(droneImage, 3)
scaleImage(flashImage, 1.5)

const physicsImages: Record<string, HTMLImageElement> = {
    'drone': droneImage,
    'flash': flashImage,
    'grenade': grenadeImage,
    'smoke': smokeImage,
    'candela': candelaImage,
    'impact': impactImage,
    'nitro': nitroImage,
    'z8': z8Image,
    'grzmot': grzmotImage,
    'blackEye': blackEyeImage
}

export default physicsImages