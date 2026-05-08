import mongoose from "mongoose"; //mongose conecta con mongo db

//función que conectará la bd de mongoDB
export const connectDB = async (): Promise<void> => {
  try {
    //process es la manera de Node de leer las variables
    //guardamos en esta variable el valor de MONGO_URI
    const mongoURI = process.env.MONGO_URI;//guarda la url de mi bd mongodb atlas

    //si no existe, es porque no esta definido el mongoURI en .env
    if (!mongoURI) {
      throw new Error("MONGO_URI is not defined in environment variables");
    }

    //await esperamos a que conecte moongose, si conecta pasamos a la siguiente linea, sino salteamos a catch
    await mongoose.connect(mongoURI);

    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection error:", error);
    //Cierra la aplicación de Node.js con código 1, que significa “terminó por error”
    process.exit(1); // corta el server si falla la DB
  }
};