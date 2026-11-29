const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Firma el APK de release con la clave privada de `credentials/` en lugar de la
 * clave de depuración pública que trae la plantilla. `credentials/` no se sube a git.
 *
 * Si falta `credentials/keystore.properties`, el build de release falla en vez de
 * firmar con la clave pública por error.
 */
const RELEASE_SIGNING = `
        release {
            def keystorePropsFile = rootProject.file('../credentials/keystore.properties')
            if (keystorePropsFile.exists()) {
                def keystoreProps = new Properties()
                keystorePropsFile.withInputStream { keystoreProps.load(it) }
                storeFile rootProject.file('../credentials/' + keystoreProps['storeFile'])
                storePassword keystoreProps['storePassword']
                keyAlias keystoreProps['keyAlias']
                keyPassword keystoreProps['keyPassword']
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (gradleConfig) => {
    let contents = gradleConfig.modResults.contents;

    if (!contents.includes("credentials/keystore.properties")) {
      contents = contents.replace(/signingConfigs\s*\{/, (match) => match + RELEASE_SIGNING);
    }

    contents = contents.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[^}]*?)signingConfig signingConfigs\.debug/,
      '$1signingConfig signingConfigs.release'
    );

    if (!/release\s*\{[^}]*signingConfig signingConfigs\.release/.test(contents)) {
      throw new Error('with-release-signing: no se ha podido cambiar la firma del build de release.');
    }

    gradleConfig.modResults.contents = contents;
    return gradleConfig;
  });
};
