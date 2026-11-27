# Rodzinne Zakupy — wersja 2

Aplikacja PWA na Androida i iPhone'a. Bez kont, logowania, haseł, kodów i zaproszeń.
Każdy telefon zapisuje własną nazwę użytkownika lokalnie. Produkty i ich status są
wspólne dla wszystkich urządzeń.

## Funkcje

- Zakładki „Do kupienia” i „Kupione”.
- Dodawanie produktów z podpisem autora.
- Oznaczanie produktu jako kupionego i przywracanie na listę.
- Edytowanie i usuwanie dowolnego produktu.
- Osobne czyszczenie całej zakładki „Do kupienia” albo „Kupione”.
- Synchronizacja w czasie rzeczywistym przez Supabase Realtime.

## Konfiguracja darmowej bazy

1. Utwórz projekt w https://supabase.com (plan Free).
2. Otwórz SQL Editor, wklej `supabase.sql` i kliknij Run.
3. W Settings -> API skopiuj Project URL i publiczny anon/publishable key.
4. W `app.js` podmień:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
5. Nie używaj klucza `service_role` ani `secret`.

### Ważne: dostęp bez logowania

Zgodnie z wymaganiem nie ma logowania ani kodu dostępu. Polityki SQL pozwalają
anonimowym użytkownikom czytać, dodawać, zmieniać i usuwać produkty. Każdy, kto
zdobędzie adres aplikacji oraz publiczny klucz projektu, może więc zmieniać listę.
Nie umieszczajcie w niej danych prywatnych. Publiczny klucz jest przeznaczony
do aplikacji klienckich; nigdy nie umieszczaj klucza service_role w kodzie.

## Darmowa publikacja i instalacja

Opublikuj pliki jako statyczną stronę HTTPS, np. przez GitHub Pages lub Cloudflare Pages.
Nie trzeba utrzymywać własnego serwera.

- Android: otwórz adres w Chrome -> menu -> „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.
- iPhone: otwórz adres w Safari -> Udostępnij -> „Dodaj do ekranu początkowego”.

To jest PWA, a nie natywny plik APK. iPhone nie instaluje APK. Jeżeli później potrzebny
będzie osobny APK, można opakować tę samą aplikację przez Capacitor, ale do codziennego
używania PWA jest prostsze i nie wymaga publikacji w sklepach.

## Ograniczenia

- Supabase Free ma limity i może wstrzymywać długo nieaktywne projekty; sprawdź aktualne
  warunki planu przed wdrożeniem.
- Nazwa użytkownika jest przechowywana na danym urządzeniu, nie jest weryfikowana.
- Przy braku internetu nie da się zsynchronizować zmian. Połączenie internetowe jest
  wymagane do wspólnej listy.
- Przy jednoczesnej edycji tej samej pozycji ostatnia zapisana zmiana wygrywa.
