# 🔗 KLink - Link Holder

KLink là ứng dụng quản lý link đơn giản, giúp bạn và bạn bè lưu trữ, phân loại và chia sẻ các link một cách dễ dàng.

## ✨ Tính năng

- **Đăng nhập đơn giản**: Tạo tài khoản nhanh chóng với username và password
- **Trang cá nhân**: Mỗi người dùng có URL riêng (`/u/username`)
- **Quản lý theo trang**: Tạo nhiều trang để phân loại links (Work, Personal, Learning, etc.)
- **Topics/Tags**: Gắn nhiều topics cho mỗi link để dễ tìm kiếm
- **URL Shortener**: Tự động tạo link rút gọn (`/s/code`)
- **Ghi chú chi tiết**: Viết bài mô tả cho mỗi link
- **Public/Private**: Tùy chọn công khai hoặc ẩn trang cá nhân
- **Tìm kiếm nhanh**: Tìm link theo tên, mô tả hoặc lọc theo topic
- **Giao diện trực quan**: Responsive, hoạt động tốt trên mọi thiết bị

## 🛠️ Công nghệ sử dụng

- **Backend**: Node.js + Express.js
- **Database**: SQLite (better-sqlite3)
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Authentication**: Express Session + bcryptjs

## 📋 Yêu cầu hệ thống

- Node.js 18+ (khuyến nghị 20+)
- npm hoặc yarn

## 🚀 Hướng dẫn cài đặt

### 1. Clone project

```bash
git clone <repository-url>
cd klink
```

### 2. Cài đặt dependencies

```bash
npm install
```

### 3. Khởi tạo database

```bash
npm run init-db
```

Lệnh này sẽ:
- Tạo folder `data/` chứa database
- Tạo các bảng cần thiết
- Tạo tài khoản demo: `demo / demo123`

### 4. Chạy ứng dụng

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

Ứng dụng sẽ chạy tại: `http://localhost:3000`

## 🐧 Deploy trên Linux

### Option 1: Sử dụng PM2 (Khuyến nghị)

1. Cài đặt PM2:
```bash
npm install -g pm2
```

2. Khởi chạy ứng dụng:
```bash
# Clone và cài đặt
git clone <repository-url>
cd klink
npm install
npm run init-db

# Khởi chạy với PM2
pm2 start server.js --name klink

# Tự động khởi động khi reboot
pm2 startup
pm2 save
```

3. Các lệnh PM2 hữu ích:
```bash
pm2 list              # Xem danh sách apps
pm2 logs klink        # Xem logs
pm2 restart klink     # Restart app
pm2 stop klink        # Dừng app
pm2 monit             # Monitor realtime
```

### Option 2: Sử dụng systemd

1. Tạo file service:
```bash
sudo nano /etc/systemd/system/klink.service
```

2. Nội dung file:
```ini
[Unit]
Description=KLink - Link Holder Application
After=network.target

[Service]
Type=simple
User=your-username
WorkingDirectory=/path/to/klink
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=SESSION_SECRET=your-super-secret-key-change-this

[Install]
WantedBy=multi-user.target
```

3. Kích hoạt service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable klink
sudo systemctl start klink

# Kiểm tra trạng thái
sudo systemctl status klink
```

### Option 3: Docker

1. Tạo Dockerfile:
```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

RUN mkdir -p data
RUN npm run init-db

EXPOSE 3000

CMD ["node", "server.js"]
```

2. Build và run:
```bash
docker build -t klink .
docker run -d -p 3000:3000 -v klink-data:/app/data --name klink klink
```

### Cấu hình Nginx (Reverse Proxy)

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### SSL với Let's Encrypt

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## ⚙️ Biến môi trường

| Biến | Mô tả | Mặc định |
|------|-------|----------|
| `PORT` | Port chạy server | `3000` |
| `SESSION_SECRET` | Secret key cho session | Random string |
| `NODE_ENV` | Môi trường (development/production) | `development` |

Tạo file `.env`:
```env
PORT=3000
SESSION_SECRET=your-very-long-and-secure-secret-key
NODE_ENV=production
```

## 📁 Cấu trúc project

```
klink/
├── config/
│   └── database.js       # Database connection
├── data/
│   └── klink.db          # SQLite database (auto-generated)
├── public/
│   ├── css/
│   │   └── style.css     # Styles
│   ├── js/
│   │   ├── auth.js       # Authentication JS
│   │   └── dashboard.js  # Dashboard JS
│   ├── index.html        # Landing page
│   ├── dashboard.html    # Dashboard
│   ├── profile.html      # Public profile
│   └── 404.html          # 404 page
├── routes/
│   ├── api.js            # API routes (CRUD)
│   ├── auth.js           # Authentication routes
│   ├── public.js         # Public profile routes
│   └── shortener.js      # URL shortener routes
├── scripts/
│   └── init-db.js        # Database initialization
├── server.js             # Main entry point
├── package.json
└── README.md
```

## 🔐 API Endpoints

### Authentication
- `POST /auth/register` - Đăng ký
- `POST /auth/login` - Đăng nhập
- `POST /auth/logout` - Đăng xuất
- `GET /auth/me` - Lấy thông tin user hiện tại
- `PUT /auth/settings` - Cập nhật cài đặt

### Pages
- `GET /api/pages` - Lấy danh sách trang
- `POST /api/pages` - Tạo trang mới
- `PUT /api/pages/:id` - Cập nhật trang
- `DELETE /api/pages/:id` - Xóa trang

### Links
- `GET /api/links` - Lấy tất cả links
- `GET /api/pages/:pageId/links` - Lấy links của 1 trang
- `POST /api/links` - Tạo link mới
- `PUT /api/links/:id` - Cập nhật link
- `DELETE /api/links/:id` - Xóa link
- `POST /api/links/:id/shorten` - Tạo link rút gọn

### Topics
- `GET /api/topics` - Lấy danh sách topics
- `POST /api/topics` - Tạo topic mới
- `PUT /api/topics/:id` - Cập nhật topic
- `DELETE /api/topics/:id` - Xóa topic

### Public
- `GET /u/:username` - Trang profile công khai
- `GET /u/:username/data` - API lấy dữ liệu profile
- `GET /s/:code` - Redirect link rút gọn

## 🎯 Sử dụng

1. **Đăng ký/Đăng nhập**: Truy cập trang chủ và tạo tài khoản
2. **Tạo trang**: Tạo các trang để phân loại links (Work, Learning, etc.)
3. **Thêm links**: Thêm URL, gắn topics, viết mô tả
4. **Chia sẻ**: Bật public và chia sẻ URL `/u/your-username`
5. **Rút gọn URL**: Sử dụng link ngắn `/s/code` để chia sẻ

## 🤝 Đóng góp

Mọi đóng góp đều được chào đón! Hãy tạo Issue hoặc Pull Request.

## 📄 License

MIT License

---

Made with ❤️ by KLink Team
