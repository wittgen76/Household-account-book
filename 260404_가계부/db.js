const firebaseConfig = {
    apiKey: "AIzaSyArNVXO89gwFYxBhmFBcDd6Y90-W2jlEIg",
    authDomain: "fampaycle01.firebaseapp.com",
    projectId: "fampaycle01",
    storageBucket: "fampaycle01.firebasestorage.app",
    messagingSenderId: "981083423423",
    appId: "1:981083423423:web:76c0611c9a0ab6618d3c0a",
    measurementId: "G-NSPNB390YD"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firestore
const db = firebase.firestore();
