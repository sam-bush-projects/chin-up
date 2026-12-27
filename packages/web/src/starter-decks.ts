/** Built-in decks, so there is something to play before writing one. */
import type { SavedDeck } from "./deck-store.js";

function deck(id: string, name: string, words: string): SavedDeck {
  return { id, name, cards: words.split(",") };
}

export const STARTER_DECKS: readonly SavedDeck[] = [
  deck(
    "animals",
    "Animals",
    "Penguin,Elephant,Kangaroo,Giraffe,Octopus,Butterfly,Crocodile,Flamingo,Hedgehog,Koala," +
      "Shark,Owl,Sloth,Cheetah,Gorilla,Peacock,Turtle,Dolphin,Skunk,Bat," +
      "Camel,Polar bear,Spider,Rabbit,Parrot,Snail,Squirrel,Lobster,Wolf,Zebra," +
      "Goldfish,Porcupine,Beaver,Rattlesnake,Hippo,Meerkat,Frog,Ostrich,Jellyfish,Raccoon," +
      "Cow,Panda,Woodpecker,Chameleon,Seahorse,Moose,Bee,Rooster,Llama,Walrus",
  ),
  deck(
    "food",
    "Food",
    "Pizza,Banana,Pancake,Popcorn,Ice cream,Spaghetti,Sushi,Taco,Watermelon,Chocolate," +
      "Cheese,Pineapple,Hot dog,Donut,Broccoli,Avocado,Scrambled eggs,Burger,Garlic bread,Honey," +
      "Peanut butter,Carrot,Lemon,Curry,Soup,Sandwich,Pretzel,Coconut,Mushroom,Birthday cake," +
      "Meatballs,Toast,Strawberry,Pumpkin pie,Pickle,Corn on the cob,Noodles,Waffle,Onion,Marshmallow," +
      "Apple,Ravioli,Cereal,Salad,Croissant,Cupcake,Dumpling,Mashed potatoes,Smoothie,Gingerbread",
  ),
  deck(
    "jobs",
    "Jobs",
    "Firefighter,Dentist,Astronaut,Teacher,Chef,Pilot,Farmer,Plumber,Hairdresser," +
      "Veterinarian,Lifeguard,Magician,Judge,Construction worker,Nurse,Librarian,Clown,Photographer,Taxi driver," +
      "Waiter,Ballet dancer,Baker,Beekeeper,Electrician,Gardener,Mail carrier,Scientist,Soldier,Tattoo artist," +
      "Train conductor,Zookeeper,Carpenter,Football coach,Florist,Journalist,Surgeon,DJ,Butcher,Tour guide," +
      "Lumberjack,Stunt performer,Window washer,Opera singer,Spy,Mechanic,Fashion designer,Weather forecaster,Referee",
  ),
  deck(
    "places",
    "Places",
    "Beach,Airport,Library,Hospital,Movie theater,Zoo,Castle,Desert,Jungle,Lighthouse," +
      "Grocery store,Theme park,Museum,Train station,Farm,Swimming pool,Volcano,Cave,Igloo,Haunted house," +
      "Space station,Treehouse,Campground,Ski slope,Playground,Bakery,Aquarium,Stadium,Hotel," +
      "Paris,New York,Egypt,Australia,North Pole,Hollywood,Japan,Venice,The Moon,Hawaii," +
      "Eiffel Tower,Great Wall of China,Mount Everest,Niagara Falls,Big Ben,Car wash,Fire station,Gym,School,Attic",
  ),
  deck(
    "act-it-out",
    "Act it out",
    "Brushing your teeth,Riding a horse,Playing the guitar,Juggling,Walking a dog,Flying a kite,Rowing a boat,Swimming,Bowling,Skiing," +
      "Taking a selfie,Rocking a baby,Blowing out candles,Climbing a ladder,Eating spaghetti,Driving a bus,Sneezing,Sleepwalking,Weightlifting,Hula hooping," +
      "Ironing a shirt,Painting a wall,Fishing,Playing tennis,Playing the drums,Making a pizza,Opening an umbrella,Building a snowman,Walking on the moon,Being a robot," +
      "Being a zombie,Flipping a pancake,Chopping onions,Putting on makeup,Milking a cow,Mowing the lawn,Shaving,Jumping on a trampoline,Throwing a snowball,Surfing," +
      "Boxing,Conducting an orchestra,Washing your hair,Wrapping a present,Catching a butterfly,Walking a tightrope,Stepping in gum,Missing the bus,Riding a roller coaster,Singing in the shower",
  ),
];
