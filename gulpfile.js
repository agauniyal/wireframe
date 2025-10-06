'use strict';

const { src, dest, series, parallel, watch } = require('gulp');
const sass = require('gulp-sass')(require('sass'));
const cssnano = require('gulp-cssnano');
const concat = require('gulp-concat');
const gulpStylelint = require('gulp-stylelint');
const sourcemaps = require('gulp-sourcemaps');
const autoprefixer = require('gulp-autoprefixer');
const eol = require('gulp-eol');
const cssfmt = require('gulp-cssfmt');
const del = require('del');
const https = require('https');
const fs = require('fs');

function download(url, destPath, cb) {
	const file = fs.createWriteStream(destPath);
	https.get(url, function(response) {
		if (response.statusCode !== 200) {
			cb(new Error('Failed to download ' + url + ' Status Code: ' + response.statusCode));
			return;
		}
		response.pipe(file);
		file.on('finish', function() {
			file.close(cb);
		});
	}).on('error', function(err) {
		fs.unlink(destPath, function() {});
		cb(err);
	});
}

function downNormalize(cb) {
	fs.access('css/normalize.css', fs.F_OK, function(err) {
		if(!err) {
			cb();
		} else {
			download('https://necolas.github.io/normalize.css/4.1.1/normalize.css', 'css/normalize.css', cb);
		}
	});
}

function downTip(cb) {
	fs.access('css/bmin.css', fs.F_OK, function(err) {
		if(!err) {
			cb();
		} else {
			download('https://cdnjs.cloudflare.com/ajax/libs/balloon-css/0.2.4/balloon.min.css', 'css/bmin.css', cb);
		}
	});
}

function clean() {
	return del([
		'min/**/*',
		'css/**/*',
		'!css/normalize.css',
		'!css/bmin.css'
	]);
}

function sassTask() {
	return src('lib/**/*.scss')
		.pipe(sourcemaps.init())
		.pipe(sass().on('error', sass.logError))
		.pipe(sourcemaps.write())
		.pipe(cssfmt())
		.pipe(eol())
		.pipe(dest('css'));
}

function cssMin() {
	return src(['css/normalize.css', 'css/**/*.css'])
		.pipe(autoprefixer({
			overrideBrowserslist: ['last 3 versions']
		}))
		.pipe(cssnano())
		.pipe(concat('wmin.css'))
		.pipe(dest('min'));
}

function lintCssTask() {
	return src(['css/**/*.css', '!css/normalize.css', '!css/bmin.css'])
		.pipe(gulpStylelint({
			reporters: [{
				failAfterError: false,
				formatter: 'string',
				console: true
			}]
		}));
}

const build = series(clean, sassTask, parallel(downNormalize, downTip), cssMin);

function watchFiles() {
	watch('lib/**/*.scss', build);
}

exports.downNormalize = downNormalize;
exports.downTip = downTip;
exports.clean = clean;
exports.sass = sassTask;
exports['css-min'] = cssMin;
exports['lint-css'] = lintCssTask;
exports.build = build;
exports.default = series(parallel(downNormalize, downTip), build);
exports.watch = watchFiles;
