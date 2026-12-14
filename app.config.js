// Dynamic app config: starts from app.json and changes what differs between builds.
//
// The development build and the standalone app get different Android IDs, so both can be
// installed on the same phone. With the same ID, installing one would replace the other.
// eas.json sets APP_VARIANT=development for the development profile.

const IS_DEV = process.env.APP_VARIANT === 'development';

module.exports = ({ config }) => ({
  ...config,
  name: IS_DEV ? 'FastWeather (Dev)' : 'FastWeather',
  android: {
    ...config.android,
    package: IS_DEV ? 'com.iiianfs.fastweather.dev' : 'com.iiianfs.fastweather',
  },
});
