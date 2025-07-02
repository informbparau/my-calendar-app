# My Calendar App

Aceasta este o aplicație React modernă pentru gestionarea și partajarea programului de tenis sau a altor activități. Aplicația permite:

- Vizualizare calendar săptămânal cu sloturi de 30 de minute
- Marcarea orelor libere pentru joc și adăugarea de notițe pentru fiecare slot
- Sloturi publice (oricine poate rezerva) sau private (doar anumite adrese de email pot vedea și rezerva)
- Salvarea și partajarea programului în cloud (Firebase)
- Autentificare cu Google (Firebase Authentication)
- Vizualizare și rezervare sloturi de către mai mulți utilizatori
- Rezervare slot de către prieteni invitați prin email (dacă au cont cu acel email)

## Project Structure

```
my-calendar-app
├── public
│   └── index.html        # Main HTML file
├── src
│   ├── components
│   │   ├── Calendar.tsx  # Calendar lunar (clasic)
│   │   ├── WeekGrid.tsx  # Calendar săptămânal cu sloturi orare, notițe și vizibilitate
│   │   └── Auth.tsx      # Autentificare cu Google
│   ├── App.tsx           # Main App component
│   ├── firebaseConfig.ts # Configurare Firebase
│   └── index.tsx         # Entry point for the React application
├── package.json           # npm configuration file
├── tsconfig.json          # TypeScript configuration file
└── README.md              # Project documentation
```

## Installation

Clonează repository-ul și instalează dependențele:

```bash
git clone <repository-url>
cd my-calendar-app
npm install
```

## Usage

Pornește aplicația cu:

```bash
npm start
```

Aplicația va porni pe http://localhost:3000.

## Features

- Calendar săptămânal cu sloturi de 30 de minute (08:00-22:00)
- Adăugare și vizualizare notițe pentru fiecare slot
- Sloturi publice sau private (cu acces pe email)
- Salvare automată în Firebase Firestore
- Autentificare cu Google
- Interfață modernă cu Material UI
- Vizualizare și partajare program cu alți utilizatori
- Rezervare slot de către prieteni invitați prin email

## License

This project is licensed under the MIT License.