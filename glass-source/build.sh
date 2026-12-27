set -e
mkdir -p dist
./node_modules/.bin/esbuild ui.tsx --bundle --minify --format=iife --target=chrome118 --jsx=automatic --define:process.env.NODE_ENV='"production"' --outfile=dist/ui.js --metafile=inputs.json
./node_modules/.bin/tailwindcss -i utils.css -o dist/utils.css --minify
cat LICENSE node_modules/{react,react-dom,scheduler,@ui-sdk/core,@ui-sdk/react,tailwindcss}/LICENSE > dist/NOTICES.txt
sed -n '28,49p' src/components/liquid-glass/glass-surface.tsx >> dist/NOTICES.txt
cp theme.css dist/
cp dist/* ../impulse/glass/
