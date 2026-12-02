// Expo reads app.json first and then this file, which only changes the app's name by build type.
//
// The development build is called "Qadhely_dev", so it is easy to tell apart on a phone. Every other
// build, a release build included, keeps the name in app.json ("Qadhely"). APP_VARIANT is set by
// the development profile in eas.json, so nobody has to rename anything by hand.
//
// Both builds share the package name, so installing one replaces the other on a phone.

module.exports = ({ config }) => ({
	...config,
	name: process.env.APP_VARIANT === "development" ? `${config.name}_dev` : config.name,
});
