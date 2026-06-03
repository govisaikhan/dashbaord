const path = require('path');

module.exports = {
  mode: 'development',
  entry: './css-entry.js',
  output: {
    filename: 'css-bundle.js',
    path: path.resolve(__dirname, '.webpack-dist'),
    publicPath: '/',
  },
  module: {
    rules: [
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
      },
    ],
  },
  devServer: {
    static: {
      directory: __dirname,
      watch: {
        ignored: /node_modules/,
      },
    },
    port: 3000,
    hot: true,
    liveReload: true,
    open: true,
  },
};
