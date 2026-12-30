BLENDER ?= blender
PYTHON ?= python3

.PHONY: help validate build-rig compile-motions build test test-parity audit viewer-install viewer-dev viewer-build viewer-lib viewer-test posters deploy-homelab deploy-homelab-quick publish-assets-dry-run publish-assets clean

help:
	@echo "Targets:"
	@echo "  make validate               - Validate rig schema and all motions/*.json against anatomical ROM limits"
	@echo "  make build-rig              - Generate canonical biomechanical rig + base figure (.blend and .glb)"
	@echo "  make compile-motions        - Compile all motions/*.json into animated .glb + slim manifest in dist/"
	@echo "  make build                  - Run full pipeline: validate -> build-rig -> compile-motions -> sync viewer assets"
	@echo "  make test                   - Run Blender and compiled movement regression checks"
	@echo "  make audit                  - Scan all compiled movements for contact and playback issues in dist/audit/"
	@echo "  make test-parity            - Compare live TypeScript RigSolver against Blender-baked GLB clips"
	@echo "  make viewer-install         - Install viewer npm dependencies"
	@echo "  make viewer-dev             - Build assets and launch interactive Three.js viewer"
	@echo "  make viewer-build           - Type-check and production-build the viewer bundle"
	@echo "  make viewer-lib             - Build embeddable Three.js library + TypeScript declarations"
	@echo "  make viewer-test            - Run Node unit tests for registry, embed bridge, and R2 publisher"
	@echo "  make posters                - Render one still per built motion into dist/posters (needs Playwright Chromium)"
	@echo "  make deploy-homelab         - Build and deploy the static viewer to the configured private host"
	@echo "  make deploy-homelab-quick   - Deploy viewer changes using verified local motion assets"
	@echo "  make publish-assets-dry-run - Validate dist/ + R2 CORS config and print versioned upload plan"
	@echo "  make publish-assets         - Apply CORS and upload versioned dist/ bundle to Cloudflare R2 (R2_BUCKET required)"
	@echo "  make clean                  - Remove generated dist/ outputs"

validate:
	$(PYTHON) scripts/validate.py

build-rig:
	mkdir -p dist/motions
	cp schemas/rig-schema.json dist/rig-schema.json
	$(BLENDER) --background --python-exit-code 1 --python scripts/build_rig.py -- --schema schemas/rig-schema.json --rig-source rig/mpfb_body_cc0.json.gz --out-dir dist

compile-motions: build-rig
	$(BLENDER) --background --python-exit-code 1 --python scripts/compile_motion.py -- --rig dist/base-figure.blend --schema schemas/rig-schema.json --motions-dir motions --out-dir dist/motions

# The compiled clips are hard linked: the same file on disk under a second name.
# Copy them where the filesystem cannot link.
sync-viewer-assets:
	rm -rf viewer/public/assets
	mkdir -p viewer/public/assets/motions viewer/public/assets/motions-source
	cp dist/base-figure.glb dist/muscle-mask.png dist/rig-schema.json viewer/public/assets/
	cp dist/motions/manifest.json viewer/public/assets/motions/
	ln -L dist/motions/*.glb viewer/public/assets/motions/ || cp -f dist/motions/*.glb viewer/public/assets/motions/
	cp motions/*.json viewer/public/assets/motions-source/

build: validate compile-motions sync-viewer-assets

test: build viewer-lib
	$(BLENDER) --background --python-exit-code 1 --python scripts/verify_rig.py -- --dist-dir dist --schema schemas/rig-schema.json --motions-dir motions --viewer-assets viewer/public/assets
	node --test scripts/audit/*.test.mjs

audit: build viewer-lib
	node scripts/audit/run.mjs

test-parity: build viewer-lib
	node scripts/verify_solver_parity.mjs

viewer-install:
	cd viewer && npm install

viewer-dev: build
	cd viewer && npm run dev

viewer-build: build
	cd viewer && npm run build

viewer-lib:
	cd viewer && npm run build:lib

viewer-test: viewer-lib
	cd viewer && npm test

posters: viewer-lib
	node scripts/render_posters.mjs

deploy-homelab:
	$(PYTHON) scripts/deploy_viewer.py

deploy-homelab-quick:
	$(PYTHON) scripts/deploy_viewer.py --quick

publish-assets-dry-run:
	node scripts/publish_r2_assets.mjs --dry-run

publish-assets:
	node scripts/publish_r2_assets.mjs

clean:
	rm -rf dist viewer/public/assets viewer/dist viewer/dist-lib
