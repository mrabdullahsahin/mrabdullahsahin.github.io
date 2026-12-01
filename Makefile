# Projeyi ayağa kaldırmak ve yönetmek için kısayollar. Liste: make help
.DEFAULT_GOAL := help
PORT ?= 4321
STAMP := node_modules/.modules.yaml

.PHONY: help doctor install dev lan stop status build build-fast preview check stats icons

help: ## Komutları listele
	@awk -F':.*## ' '/^[a-z-]+:.*## / {printf "  make %-12s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

doctor: ## Node ve pnpm sürümlerini kontrol et
	@command -v node >/dev/null || { echo "Node yok. Node 24+ kur (nvm install 24)."; exit 1; }
	@node -e 'process.exit(+process.versions.node.split(".")[0] >= 24 ? 0 : 1)' || { echo "Node 24+ gerekli, mevcut: $$(node -v)"; exit 1; }
	@command -v pnpm >/dev/null || { echo "pnpm yok. Çalıştır: corepack enable"; exit 1; }
	@echo "node $$(node -v), pnpm $$(pnpm -v)"

# bağımlılıklar yalnızca package.json veya lock dosyası değişince yeniden kurulur
$(STAMP): package.json pnpm-lock.yaml
	@$(MAKE) --no-print-directory doctor
	pnpm install
	@touch $@

install: $(STAMP) ## Bağımlılıkları kur

dev: $(STAMP) ## Geliştirme sunucusu (PORT=4321)
	pnpm dev --port $(PORT)

lan: $(STAMP) ## Aynı ağdaki telefondan da açılabilen sunucu
	pnpm dev --port $(PORT) --host

stop: ## Arka planda kalan geliştirme sunucusunu durdur
	pnpm exec astro dev stop

status: ## Geliştirme sunucusu çalışıyor mu
	pnpm exec astro dev status

build: $(STAMP) ## Canlıdaki gibi derle (GitHub istatistiklerini çeker)
	pnpm build

build-fast: $(STAMP) ## İstatistik çekmeden hızlı derle
	SKIP_GITHUB_STATS=1 pnpm build

preview: build-fast ## Derle ve çıktıyı yerelde aç
	pnpm preview --port $(PORT)

check: $(STAMP) ## Tip kontrolü
	pnpm check

stats: $(STAMP) ## GitHub istatistiklerini yenile
	pnpm stats

icons: $(STAMP) ## İkonları logodan yeniden üret
	pnpm icons
