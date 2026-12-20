# Around the block

Förstapersonsspel i webbläsaren. Försvara en stad mot vågor av fiender och bossar, eller spela mot andra över nätet.

## Spela på din dator

```
python start.py
```

Spelet öppnas på http://127.0.0.1:8737/. Om Node är installerat startar också servern för **Play online** (port 8738), så du kan prova spel över nätet med två flikar.

## Spela över nätet

Spelet ligger på GitHub Pages och servern på Render.com. Båda är gratis.

1. Logga in på https://render.com med ditt GitHub-konto.
2. Välj **New → Blueprint** och sedan repot `around-the-block`. Render läser `render.yaml` och skapar servern `city-shooter` med gratisplanen.
3. När servern är igång får den en adress, till exempel `https://city-shooter.onrender.com`.
4. Skriv in adressen i `js/net.js`, med `wss://` i stället för `https://`:
   ```js
   const ONLINE = 'wss://city-shooter.onrender.com';
   ```
5. Committa och pusha. Spelet på GitHub Pages använder då servern.

Gratisservern somnar när ingen har spelat på 15 minuter. Första gången efter det tar det upp till en minut innan man kommer in.

En annan server går att prova utan att ändra koden: lägg till `?server=wss://adressen` sist i spelets adress.

## Lägen

Man spelar i rundor på högst tre minuter. Den som dör är ute och tittar på tills nästa runda.

- **Red vs blue:** två lag. Laget som har folk kvar när de andra är ute vinner rundan. Tar tiden slut vinner laget med flest kvar.
- **Everyone vs everyone:** alla mot alla. Den sista som lever vinner rundan.

Är man för få för rundor (ingen i andra laget, eller bara en spelare) föds man om direkt tills fler kommer.

Alla som väljer samma stad och samma läge hamnar i samma match, högst 12 spelare.
