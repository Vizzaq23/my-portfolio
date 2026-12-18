const path = require('node:path');
const root = process.env.PORTFOLIO_ROOT || path.resolve(__dirname, '..');
const ts = require(path.join(root, 'node_modules/typescript'));
const base = path.resolve(__dirname, '..');
const dep = path.join(root, 'node_modules').replaceAll('\\', '/');
const { fileNames, options, errors } = ts.parseJsonConfigFileContent(
  {
    compilerOptions: {
      target: 'ES2022',
      lib: ['DOM', 'dom.iterable', 'ESNext'],
      jsx: 'react-jsx',
      module: 'ESNext',
      moduleResolution: 'bundler',
      isolatedModules: true,
      strict: true,
      noEmit: true,
      allowImportingTsExtensions: true,
      skipLibCheck: true,
      esModuleInterop: true,
      resolveJsonModule: true,
      noUnusedLocals: true,
      noUnusedParameters: true,
      typeRoots: [dep + '/@types'],
      types: ['react', 'react-dom', 'three'],
      paths: {
        three: [dep + '/@types/three/index.d.ts'],
        'three/addons/*': [dep + '/@types/three/examples/jsm/*'],
        react: [dep + '/@types/react/index.d.ts'],
        'react/*': [dep + '/@types/react/*'],
        'react-dom/*': [dep + '/@types/react-dom/*'],
        '*': [dep + '/*'],
      },
    },
    include: ['src/**/*.tsx', 'src/**/*.ts'],
  },
  ts.sys,
  base,
);
const p = ts.createProgram(fileNames, options);
const problems = [...errors, ...ts.getPreEmitDiagnostics(p)];
if (problems.length) {
  console.error(
    ts.formatDiagnostics(problems, {
      getCanonicalFileName: (x) => x,
      getCurrentDirectory: () => base,
      getNewLine: () => '\n',
    }),
  );
  process.exitCode = 1;
}
console.log('TypeScript', ts.version, fileNames.length, 'modules,', problems.length, 'issues');
