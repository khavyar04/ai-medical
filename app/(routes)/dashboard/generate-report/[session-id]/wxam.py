import numpy as np
import pandas as pd
numbers = np.random.radiant(1,100)
print(numbers)
df = pd.DataFrame(numbers, columns=['Random_numbers'])
df.to_csv("random_numbers.csv / index = False ")
print("csv file created successfully")
    