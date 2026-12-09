class GoogleStrategy {
    constructor(clienteGoogle) {
        this.clienteGoogle = clienteGoogle;
    }

    generarUrlAutorizacion(estado) {
        return this.clienteGoogle.generateAuthUrl({
            access_type: 'offline',
            scope: ['openid', 'email', 'profile'],
            state: estado,
            prompt: 'select_account'
        });
    }
}

module.exports = GoogleStrategy;