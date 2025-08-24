<p align="center">
  <img src="./assets/logos/logo.png" alt="SafeReport Logo" height="160"/>
</p>

# SafeReport

Aplicativo de **segurança urbana** desenvolvido em **React Native** com **Expo**. Centraliza o **registro de ocorrências via SINESP (Delegacia Virtual)**, o **mapeamento de ocorrências** com base na geolocalização e o **traçado de rotas com contexto de risco**, com possibilidade de **análises por IA** em etapas futuras.

> **Aviso legal:** Não há afiliação com o SINESP/Delegacia Virtual nem com o Fogo Cruzado. Respeite os termos de uso e políticas de dados dessas plataformas.

## 📚 Sumário

- [📱 Funcionalidades previstas](#funcionalidades)
- [🛠️ Tecnologias](#tecnologias)
- [🧩 Plataformas e ambiente](#platforms)
- [⚙️ Variáveis de ambiente](#env)
- [🔧 Configuração manual após `expo prebuild`](#android-config)
- [🚀 Como executar](#como-executar)
- [🔗 Repositório](#repositorio)
- [🧠 Observações técnicas](#observacoes-tecnicas)
- [📄 Licença](#licenca)
- [👥 Autores](#autores)

## 📱 Funcionalidades previstas <a id="funcionalidades"></a>

- **Registro de ocorrências via SINESP (Delegacia Virtual)** integrado no app por WebView. _Anonimato quando disponível na plataforma oficial._
- **Geolocalização** do usuário para consulta e filtragem de ocorrências.
- **Mapa interativo** com ocorrências de violência a partir da [API Fogo Cruzado](https://api.fogocruzado.org.br), com filtros de raio, período e tipo.
- **Rotas com contexto de segurança:** visualização das ocorrências ao longo do trajeto.
- **Interface acessível e objetiva** para uso comunitário.
- _(Em estudo)_ **Criptografia de ponta a ponta** para dados sensíveis e **armazenamento mínimo** no dispositivo.
- _(Em estudo)_ **Módulo de IA** para geração de **insights** a partir dos dados do Fogo Cruzado.

## 🛠️ Tecnologias <a id="tecnologias"></a>

- **React Native** + **Expo** (EAS/Dev Client)
- **TypeScript**
- **React Navigation** (native stack + bottom tabs)
- **Context API** com tipagem e persistência (**AsyncStorage**); dados sensíveis em **Expo SecureStore**
- **React Native Paper** (UI)
- **react-native-webview** (integração com SINESP/Delegacia Virtual)
- **Axios** para consumo da **API Fogo Cruzado**
- **react-native-maps** (mapas) + Google Maps SDK
- **Expo Location** (geolocalização) e **Notifications** (push/permissões)

## 🧩 Plataformas e ambiente <a id="platforms"></a>

- **Plataforma alvo:** Android (inicialmente).
- **Ambiente de desenvolvimento oficial:** Windows (10/11).
- **Compatibilidade planejada:** iOS/macOS (futuro).
- **Observação:** As instruções abaixo consideram Android/Windows. Veja a seção [Configuração manual](#android-config) para ajustes após o `prebuild`.

## ⚙️ Variáveis de ambiente <a id="env"></a>

Este projeto utiliza variáveis de ambiente para lidar com credenciais sensíveis de APIs externas.

### Como configurar

1. **Crie um ambiente com variáveis no EAS:**

```bash
eas env:create
```

2. **Baixe as variáveis localmente:**

```bash
eas env:pull --environment development
```

Isso irá gerar automaticamente um arquivo **`.env.local`** na raiz do projeto com o conteúdo do ambiente de desenvolvimento.

> ⚠️ O arquivo `.env.local` é ignorado pelo Git e **não deve ser versionado**.

## 🔧 Configuração manual após `expo prebuild` <a id="android-config"></a>

Após gerar a pasta `android/` (**`npx expo prebuild --clean`**), aplique as modificações abaixo para que o projeto funcione corretamente:

### 1) `android/app/build.gradle`

- **Adicionar dependências do Firebase**:

```groovy
dependencies {
  implementation platform('com.google.firebase:firebase-bom:33.15.0')
  implementation 'com.google.firebase:firebase-analytics'
}
```

- **Adicionar o plugin do Google Services** (no fim do arquivo):

```groovy
apply plugin: 'com.google.gms.google-services'
```

- **Garantir `signingConfigs.debug`**:

```groovy
signingConfigs {
  debug {
    storeFile file('debug.keystore')
    storePassword 'android'
    keyAlias 'androiddebugkey'
    keyPassword 'android'
  }
}
```

### 2) `android/build.gradle`

Este arquivo não precisa de modificações **desde que** a versão do Google Services seja compatível (`4.4.x`).

Se necessário, atualize:

```groovy
classpath 'com.google.gms:google-services:4.4.2'
```

### 3) `android/local.properties`

Arquivo **obrigatório para builds locais**. Crie-o na raiz de `android/` (exemplo Windows):

```properties
sdk.dir=C:\\Users\\SEU_USUARIO\\AppData\\Local\\Android\\Sdk
```

> Este arquivo **não deve ser versionado**.

## 🚀 Como executar <a id="como-executar"></a>

1. **Clonar o repositório**

```bash
git clone https://github.com/dev-lovers/safereport-app.git
cd safereport-app
```

2. **Instalar dependências**

```bash
npm install
```

3. **Criar arquivos de configuração sensíveis (não versionados)**

- `.env.local` → [Variáveis de ambiente](#env)
- `android/` → [Configuração manual](#android-config)

4. **Executar em dispositivo físico** (obrigatório para notificações push)

```bash
npm run android
```

## 🔗 Repositório <a id="repositorio"></a>

Acesse: **[https://github.com/dev-lovers/safereport-app](https://github.com/dev-lovers/safereport-app)**

## 🧠 Observações técnicas <a id="observacoes-tecnicas"></a>

- Arquitetura escalável com separação de contexto por domínio
- Navegação desacoplada e tipada
- Modularização por funcionalidade (pasta `screens/`)
- Alias de paths configurado via `tsconfig.json` e `babel.config.js`
- Integração com Firebase usando **FCM V1**
- Integração com **API Fogo Cruzado** para visualização de ocorrências georreferenciadas
- **Notificações** compatíveis apenas com **dispositivo físico**

## 📄 Licença <a id="licenca"></a>

Projeto **acadêmico** sem fins lucrativos. Direitos reservados à equipe de desenvolvimento.

## 👥 Autores <a id="autores"></a>

- **Rafael Sampaio de Jesus**
- **Taciano Santos da Hora**
