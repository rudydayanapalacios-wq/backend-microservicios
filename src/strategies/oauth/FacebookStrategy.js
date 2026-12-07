class FacebookStrategy {
    constructor(clienteFacebook) {
        this.clienteFacebook = clienteFacebook;
    }

    generarUrlAutorizacion(estado) {
        const parametros = new URLSearchParams({
            client_id: this.clienteFacebook.clientId,
            redirect_uri: this.clienteFacebook.redirectUri,
            scope: 'email,public_profile',
            response_type: 'code',
            state: estado
        });

        return `https://www.facebook.com/v27.0/dialog/oauth?${parametros.toString()}`;
    }
}

module.exports = FacebookStrategy;