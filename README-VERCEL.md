# Taxi Application - Vercel Deployment

ეს არის ტაქსი აპლიკაცია, რომელიც ადაპტირებულია Vercel-ზე გასაშვებად.

## მოქმედება

### ლოკალურად გასაშვებად (ფრონტენდი + ბექენდი ერთად):

```bash
# გაუშვის ორივეს - Next.js და Socket.IO სერვერს
npm run all
```

### Vercel-ზე გასაშვებად:

```bash
# ააგებს პროექტს
npm run build

# გაუშვებს Vercel-ისთვის
npm run vercel-start

# სრული დეპლოიმენტი
npm run deploy
```

## სტრუქტურა

- **Frontend**: Next.js აპლიკაცია
- **Backend**: Socket.IO ინტეგრირებულია Next.js API routes-ში
- **Database**: Supabase
- **Real-time**: Socket.IO მიმოცვლისთვის

## როგორ მუშაობს Vercel-ზე:

1. **Socket.IO Integration**: Socket.IO სერვერი ინტეგრირებულია `/api/socket` endpoint-ში
2. **Auto-detection**: ფრონტენდი ავტომატურად ამოწმებს environment-ს და არჩევს სწორ კონფიგურაციას
3. **Single Deployment**: ერთი დეპლოიმენტით გაეშვება როგორც ფრონტენდი, ისე ბექენდი

## Environment Variables:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

## მთავარი ფაილები:

- `pages/api/socket.ts` - Socket.IO სერვერი Vercel-ისთვის
- `contexts/socket-context.tsx` - Socket.IO კლიენტი ავტო-დეტექციით
- `vercel.json` - Vercel კონფიგურაცია
- `start-vercel.js` - სტარტაპ სკრიპტი პროდაქშენისთვის

## გამოყენება:

1. ლოკალურად გაუშვით `npm run all`
2. გადადით `http://localhost:3000`
3. Vercel-ზე გასაშვებად გაუშვით `npm run deploy`

აპლიკაცია ავტომატურად გადართავს localhost:3002 (დეველოპმენტი) და იმავე დომენის /api/socket (პროდაქშენი) კონფიგურაციებს.
