const GoogleStrategy = require('./GoogleStrategy');
const FacebookStrategy = require('./FacebookStrategy');

class OAuthStrategyFactory {
    static crearEstrategia(proveedor, cliente) {
        switch (proveedor) {
            case 'google':
                return new GoogleStrategy(cliente);

            case 'facebook':
                return new FacebookStrategy(cliente);

            default:
                throw new Error('Proveedor OAuth no soportado');
        }
    }
}

module.exports = OAuthStrategyFactory;