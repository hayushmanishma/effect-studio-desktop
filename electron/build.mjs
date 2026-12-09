// Desktop-only client build: the hosted TanStack application remains unchanged.
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
const outDir = process.argv[2];
if (!outDir || !path.isAbsolute(outDir)) throw new Error('Pass an absolute temporary output directory.');
await build({configFile:false,root:path.resolve('electron'),plugins:[react(),tailwindcss()],resolve:{alias:{'@':path.resolve('src')}},build:{outDir,emptyOutDir:true},base:'/'});
