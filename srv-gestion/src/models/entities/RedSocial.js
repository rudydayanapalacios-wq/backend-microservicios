    class RedSocial {
    #nombre;

    constructor(nombre) {
        this.nombre = nombre;
    }

    get nombre() {
        return this.#nombre;
    }

    set nombre(valor) {
        if (typeof valor !== 'string' || !valor.trim()) {
            const error = new Error('El nombre de la red social es obligatorio');
            error.name = 'ValidationError';
            throw error;
        }

        if (valor.trim().length > 50) {
            const error = new Error('El nombre no puede superar los 50 caracteres');
            error.name = 'ValidationError';
            throw error;
        }

        this.#nombre = valor.trim();
    }
}

module.exports = RedSocial;