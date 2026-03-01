import bcrypt from "bcrypt";

const password = "Nicole1212mm..";

const generarHash = async () => {
  const hash = await bcrypt.hash(password, 10);
  console.log(hash);
};

generarHash();
