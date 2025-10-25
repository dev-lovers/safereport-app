<p align="center">
  <img src="./assets/logos/logo.png" alt="SafeReport Logo" height="160"/>
</p>

# SafeReport

Aplicativo de **segurança urbana** desenvolvido em **React Native** com **Expo**. Centraliza o **registro de ocorrências via SINESP (Delegacia Virtual)**, o **mapeamento de ocorrências** com base na geolocalização e o **traçado de rotas com contexto de risco** com **análises por IA**.

> **Aviso legal:** Não há afiliação com o SINESP/Delegacia Virtual nem com o Fogo Cruzado. Respeite os termos de uso e políticas de dados dessas plataformas.

## 📚 Sumário

- [📱 Funcionalidades previstas](#funcionalidades)
- [🛠️ Tecnologias](#tecnologias)
- [🧩 Plataformas e ambiente](#platforms)
- [⚙️ Variáveis de ambiente](#env)
- [🔧 Configuração manual após `expo prebuild`](#android-config)
- [🏗️ Build local (EAS Local)](#build-local)
- [🚀 Como executar](#como-executar)
- [🔗 Repositório](#repositorio)
- [🧠 Observações técnicas](#observacoes-tecnicas)
- [📄 Licença](#licenca)
- [👥 Autores](#autores)

## 📱 Funcionalidades previstas <a id="funcionalidades"></a>

- **Registro de ocorrências via SINESP (Delegacia Virtual)**.
- **Geolocalização** do usuário para consulta de ocorrências.
- **Mapa interativo** com ocorrências criminais a partir da [API Fogo Cruzado](https://api.fogocruzado.org.br).
- **Rotas com contexto de segurança:** visualização das ocorrências ao longo do trajeto.
- **Interface acessível e objetiva** para uso comunitário.

## 🛠️ Tecnologias <a id="tecnologias"></a>

- **React Native** + **Expo** (EAS/Dev Client)
- **TypeScript**
- **React Navigation** (native stack + bottom tabs)
- **Context API** com tipagem e persistência (**AsyncStorage**); dados sensíveis em **Expo SecureStore**
- **React Native Paper** (UI)
- **Axios** para consumo de **APIs**
- **react-native-maps** (mapas) + Google Maps SDK
- **Expo Location** (geolocalização)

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
    implementation(platform("com.google.firebase:firebase-bom:34.4.0"))
    implementation("com.google.firebase:firebase-analytics")
  }
  ```

- **Adicionar o plugin do Google Services** (no fim do arquivo):

  ```groovy
  apply plugin: 'com.google.gms.google-services'
  ```

### 2) `android/build.gradle`

Este arquivo não precisa de modificações **desde que** a versão do Google Services seja compatível (`4.4.x`).

Se necessário, atualize:

```groovy
classpath('com.google.gms:google-services:4.4.4')
```

### 3) `android/local.properties`

Arquivo **obrigatório para builds locais**. Crie-o na raiz de `android/`:

Exemplo Windows:

```properties
sdk.dir=C:\\Users\\YOUR_USERNAME\\AppData\\Local\\Android\\Sdk
```

Exemplo Linux (WSL):

```properties
sdk.dir=/mnt/c/Users/YOUR_USERNAME/AppData/Local/Android/Sdk
```

> Este arquivo **não deve ser versionado**.

## 🏗️ Build local (EAS Local e Gradle) <a id="build-local"></a>

### Visão geral

- **EAS Build Local** gera o mesmo artefato que o EAS Cloud, porém **na sua máquina**.
- **Assinatura**: usamos a **mesma keystore** do EAS Cloud (upload key) via `credentials.json`.
- **Limitação de plataforma**: EAS Local **não suporta Windows nativo** para build Android. Use **WSL2 (Ubuntu)** ou um host **Linux/macOS**.

### 1) Preparar credenciais (keystore do EAS Cloud)

Baixe o keystore já usado pelo EAS (upload key):

```bash
eas credentials -p android
# Escolha o projeto → Android → Keystore → Download
# Anote: keystorePassword, keyAlias, keyPassword
```

Organize os arquivos:

```bash
mkdir -p keys
mv ~/Downloads/<your-keystore>.jks ./keys/your-keystore.jks
```

Crie `credentials.json` na **raiz**:

```json
{
  "android": {
    "keystore": {
      "keystorePath": "keys/your-keystore.jks",
      "keystorePassword": "********",
      "keyAlias": "********",
      "keyPassword": "********"
    }
  }
}
```

### 2) EAS Local no **WSL2 (Ubuntu)**

> Use uma pasta **nativa do WSL** (ex.: `~/dev/safereport-app`) para evitar problemas de IO/permissões.

```bash
# Pré-requisitos
sudo apt update
sudo apt install -y wget unzip git curl openjdk-17-jdk

# Java 17
echo 'export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64' >> ~/.bashrc
echo 'export ANDROID_HOME=$HOME/Android/Sdk' >> ~/.bashrc
echo 'export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$JAVA_HOME/bin' >> ~/.bashrc
source ~/.bashrc

# Android SDK (command-line tools)
mkdir -p $ANDROID_HOME/cmdline-tools
cd $ANDROID_HOME/cmdline-tools
wget https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -O cmdtools.zip
unzip cmdtools.zip
mv cmdline-tools latest

yes | sdkmanager --licenses
sdkmanager "platform-tools" "platforms;android-34" "build-tools;34.0.0"

# Node + EAS CLI
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
npm i -g eas-cli

# No projeto (dentro do WSL)
cd ~/dev/safereport-app
npm ci
eas credentials -p android   # conferir credenciais
eas build -p android --profile preview --local   # APK
# ou
eas build -p android --profile production --local # AAB
```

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
   - `credentials.json` / `keys/*.jks` → [Build local](#build-local)
   - `android/local.properties` → [Configuração manual](#android-config)

4. **Executar em dispositivo físico**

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

## 📄 Licença <a id="licenca"></a>

Projeto **acadêmico** sem fins lucrativos. Direitos reservados à equipe de desenvolvimento.

## 👥 Autores <a id="autores"></a>

- **Rafael Sampaio de Jesus**
- **Taciano Santos da Hora**
