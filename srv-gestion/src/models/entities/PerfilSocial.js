class PerfilSocial {
    #usuarioId;
    #redSocialId;
    #url;

    constructor(usuarioId, redSocialId, url) {
        this.usuarioId = usuarioId;
        this.redSocialId = redSocialId;
        this.url = url;
    }

    get usuarioId() {
        return this.#usuarioId;
    }

    set usuarioId(valor) {
        if (!Number.isInteger(Number(valor)) || Number(valor) <= 0) {
            const error = new Error('El ID del usuario no es válido');
            error.name = 'ValidationError';
            throw error;
        }

        this.#usuarioId = Number(valor);
    }

    get redSocialId() {
        return this.#redSocialId;
    }

    set redSocialId(valor) {
        if (!Number.isInteger(Number(valor)) || Number(valor) <= 0) {
            const error = new Error('El ID de la red social no es válido');
            error.name = 'ValidationError';
            throw error;
        }

        this.#redSocialId = Number(valor);
    }

    get url() {
        return this.#url;
    }

    set url(valor) {
        try {
            const direccion = new URL(valor);

            if (
                direccion.protocol !== 'http:' &&
                direccion.protocol !== 'https:'
            ) {
                throw new Error();
            }

            this.#url = valor;
        } catch {
            const error = new Error('La URL del perfil no es válida');
            error.name = 'ValidationError';
            throw error;
        }
    }
}

module.exports = PerfilSocial;