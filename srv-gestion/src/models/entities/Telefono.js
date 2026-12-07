class Telefono {
    #usuarioId;
    #numero;
    #tipo;

    constructor(usuarioId, numero, tipo) {
        this.usuarioId = usuarioId;
        this.numero = numero;
        this.tipo = tipo;
    }

    get usuarioId() {
        return this.#usuarioId;
    }

    set usuarioId(valor) {
        if (valor === null) {
            this.#usuarioId = null;
            return;
        }

        if (!Number.isInteger(Number(valor)) || Number(valor) <= 0) {
            const error = new Error('El ID del usuario no es válido');
            error.name = 'ValidationError';
            throw error;
        }

        this.#usuarioId = Number(valor);
    }

    get numero() {
        return this.#numero;
    }

    set numero(valor) {
        if (typeof valor !== 'string' || !/^\+?\d{7,15}$/.test(valor)) {
            const error = new Error('El número debe tener entre 7 y 15 dígitos');
            error.name = 'ValidationError';
            throw error;
        }

        this.#numero = valor;
    }

    get tipo() {
        return this.#tipo;
    }

    set tipo(valor) {
        const tiposPermitidos = ['Celular', 'Fijo', 'Trabajo', 'Otro'];

        if (!tiposPermitidos.includes(valor)) {
            const error = new Error('El tipo de teléfono no es válido');
            error.name = 'ValidationError';
            throw error;
        }

        this.#tipo = valor;
    }
}

module.exports = Telefono;