.DEFAULT_GOAL := local
.PHONY: local setup build decrypt help

local: index.html ## Build (if changed) and open both encrypted and decrypted pages locally
	@(sleep 0.5 && open http://localhost:8000/) &
	@(sleep 0.5 && open http://localhost:8000/src/) &
	python3 -m http.server 8000

setup: ## Install dependencies, create .env, and decrypt initial file
	chmod +x setup.sh
	./setup.sh

build: index.html ## Encrypt src/index.html into root index.html

index.html: src/index.html password_page.html
	npx dotenv -- staticrypt src/index.html -d . --short \
		-t password_page.html \
		--template-title "Anna & Niko" \
		--template-instructions "Please enter the guest password to view the Portland Activity Guide." \
		--template-button "Unlock"

decrypt: ## Decrypt root index.html into src/index.html
	npx dotenv -- staticrypt index.html --decrypt -d src

help: ## Show available make targets
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-10s\033[0m %s\n", $$1, $$2}'

