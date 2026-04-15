# Logistics Blockchain Supply Chain

Blockchain asosidagi logistika yechimi:

1. Mahsulotni tizimga birinchi marta kiritish
2. Mahsulot joylashuvini real vaqt kuzatish
3. Yetkazib berish holatini yangilash
4. Mahsulot haqiqiyligini tekshirish
5. Ownership transfer: Manufacturer -> Distributor -> Retailer
6. Butun supply chain bo'yicha audit trail olish

`requirements/` papkasida siz bergan har bir topshiriq gapi alohida fayl ko'rinishida tayyorlandi.

## Strukturasi

```
.
|-- blockchain/
|   |-- contracts/LogisticsSupplyChain.sol
|   |-- scripts/deploy.js
|   `-- test/LogisticsSupplyChain.test.js
|-- backend/
|   |-- src/server.js
|   |-- src/contractClient.js
|   `-- .env.example
|-- frontend/
|   |-- index.html
|   |-- app.js
|   `-- styles.css
|-- requirements/
`-- render.yaml
```

## 1) Blockchain qismi (Hardhat)

```bash
cd blockchain
npm install
npm run compile
npm test
```

Local node:

```bash
cd blockchain
npm run node
```

Yangi terminalda deploy:

```bash
cd blockchain
npm run deploy:local
```

Deploy bo'lgandan keyin contract address ni backend `.env` ga qo'ying.

## 2) Backend (Express + Ethers + Socket.IO)

```bash
cd backend
npm install
cp .env.example .env
```

`.env` qiymatlari:

- `RPC_URL`: node URL (masalan `http://127.0.0.1:8545`)
- `CONTRACT_ADDRESS`: deploy bo'lgan contract manzili
- `PRIVATE_KEY`: manufacturer wallet private key
- `PORT`: backend port
- `CORS_ORIGIN`: frontend manzili

Ishga tushirish:

```bash
cd backend
npm start
```

## 3) Frontend (Static Dashboard)

Frontend oddiy static fayllar bilan yozilgan.

```bash
cd frontend
# index.html ni browserda oching
```

`API Base URL` ni backend manziliga moslab qo'ying (masalan `http://localhost:4000`).

## API Endpointlar

- `POST /api/products/register`
- `POST /api/products/:productRef/location`
- `POST /api/products/:productRef/status`
- `POST /api/products/:productRef/transfer`
- `POST /api/products/:productRef/authenticity`
- `GET /api/products/verify/:serialNumber`
- `GET /api/products/:productRef/summary`
- `GET /api/products/:productRef/audit`
- `GET /api/health`

`productRef` ga product hash (`bytes32`) yoki serial number berishingiz mumkin.

## GitHub ga yuklash

Repo URL:

`https://github.com/MicasaJeager/8.git`

Commandlar:

```bash
git init
git branch -M main
git remote add origin https://github.com/MicasaJeager/8.git
git add .
git commit -m "feat: logistics blockchain supply chain project"
git push -u origin main
```

## Free serverga deploy

### Backend: Render (free)

1. Render hisobingizda yangi `Web Service` yarating yoki repo import qiling.
2. `render.yaml` orqali auto-config ishlaydi.
3. Environment variables kiriting:
   - `RPC_URL`
   - `CONTRACT_ADDRESS`
   - `PRIVATE_KEY`
   - `CORS_ORIGIN`

### Frontend: Netlify (free)

1. Netlify ga `frontend/` papkani deploy qiling.
2. Agar kerak bo'lsa CORS uchun backendda `CORS_ORIGIN` ni Netlify domain ga qo'ying.

### Frontend: GitHub Pages (free, auto)

Repo ichida `.github/workflows/deploy-frontend-pages.yml` qo'shilgan.
`main` branchga push bo'lganda `frontend/` papkasi GitHub Pages ga avtomatik deploy qilinadi.

Kutiladigan URL:

`https://micasajeager.github.io/8/`

## Eslatma

- Contract owner (manufacturer) boshqa accountlarga role beradi:
  - Distributor: `2`
  - Retailer: `3`
- Ownership transfer faqat shu ketma-ketlikda ruxsat etiladi:
  - Manufacturer -> Distributor
  - Distributor -> Retailer
