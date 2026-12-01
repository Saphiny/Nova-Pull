import { GameProvider } from './store/gameState';
import { GameHud } from './components/ui/GameHud';
import { PackOpeningStage } from './components/pack/PackOpeningStage';
import { CardAlbum } from './components/album/CardAlbum';

export function App() {
  return (
    <GameProvider>
      <main style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 16 }}>
        <GameHud />
        <PackOpeningStage />
        <CardAlbum />
      </main>
    </GameProvider>
  );
}

export default App;
