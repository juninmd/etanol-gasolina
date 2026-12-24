import {AppRegistry, Platform} from 'react-native';
import Raiz from './src/Raiz';

// O projeto nativo gerado pelo Expo registra o componente raiz como "main".
const appName = 'main';

AppRegistry.registerComponent(appName, () => Raiz);

if (Platform.OS === 'web') {
  const rootTag =
    document.getElementById('root') || document.getElementById('main');
  AppRegistry.runApplication(appName, {rootTag});
}
