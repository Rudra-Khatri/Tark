import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "vendor-react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: "vendor-katex", test: /node_modules[\\/]katex[\\/]/ },
            { name: "vendor-lucide", test: /node_modules[\\/]lucide-react[\\/]/ },
            { name: "data-bank", test: /[\\/](bank|curriculum)\.ts$/ },
          ],
        },
      },
    },
  },
});
