class Usuario {
    #nombre;
    #fechaNacimiento;
    #ciudad;

    constructor(nombre, fechaNacimiento, ciudad) {
        this.nombre = nombre;
        this.fechaNacimiento = fechaNacimiento;
        this.ciudad = ciudad;
    }

    // Obtener nombre
    get nombre() {
        return this.#nombre;
    }

    // Validar y modificar nombre
    set nombre(valor) {
        if (typeof valor !== 'string' || !valor.trim()) {
            throw new Error('El nombre es obligatorio');
        }

        if (valor.trim().length > 100) {
            throw new Error('El nombre no puede superar los 100 caracteres');
        }

        this.#nombre = valor.trim();
    }

    // Obtener fecha de nacimiento
    get fechaNacimiento() {
        return this.#fechaNacimiento;
    }

    // Validar y modificar fecha de nacimiento
    set fechaNacimiento(valor) {
        const fecha = new Date(`${valor}T00:00:00`);

        if (
            typeof valor !== 'string' ||
            Number.isNaN(fecha.getTime()) ||
            fecha.toISOString().slice(0, 10) !== valor ||
            fecha > new Date()
        ) {
            throw new Error('La fecha de nacimiento no es válida');
        }

        this.#fechaNacimiento = valor;
    }

    // Obtener ciudad
    get ciudad() {
        return this.#ciudad;
    }

    // Validar y modificar ciudad
    set ciudad(valor) {
        this.#ciudad = valor ? valor.trim() : null;
    }
}

module.exports = Usuario;